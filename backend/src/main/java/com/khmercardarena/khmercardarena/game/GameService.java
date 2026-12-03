package com.khmercardarena.khmercardarena.game;

import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.khmercardarena.khmercardarena.game.GameDtos.GameState;
import com.khmercardarena.khmercardarena.game.GameTable.HumanInfo;
import com.khmercardarena.khmercardarena.game.GameTable.SeatResult;
import com.khmercardarena.khmercardarena.room.Room;
import com.khmercardarena.khmercardarena.room.RoomEventPublisher;
import com.khmercardarena.khmercardarena.room.RoomPlayer;
import com.khmercardarena.khmercardarena.room.RoomPlayerRepository;
import com.khmercardarena.khmercardarena.room.RoomRepository;
import com.khmercardarena.khmercardarena.user.User;
import com.khmercardarena.khmercardarena.user.UserRepository;

import jakarta.annotation.PreDestroy;

/**
 * Runs the server-authoritative baccarat loop for every room that is playing:
 * BETTING (timer) -> RESULT (cards revealed, chips settled) -> BETTING ...
 * State is pushed to /topic/room/{roomId}/game.
 */
@Service
public class GameService {

    private static final Logger log = LoggerFactory.getLogger(GameService.class);

    /** How long players can bet / how long a result stays on screen (configurable for tests). */
    @Value("${game.bet-millis:20000}")
    private long betMillis = 20_000;

    @Value("${game.result-millis:10000}")
    private long resultMillis = 10_000;
    /** A table closes after this many rounds in a row without any human bet. */
    public static final int IDLE_ROUND_LIMIT = 5;

    private final RoomRepository roomRepository;
    private final RoomPlayerRepository roomPlayerRepository;
    private final UserRepository userRepository;
    private final GameSettlementService settlementService;
    private final SimpMessagingTemplate messagingTemplate;
    private final RoomEventPublisher roomEvents;

    private final ConcurrentHashMap<Long, GameTable> tables = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<Long, ScheduledFuture<?>> timers = new ConcurrentHashMap<>();
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2, runnable -> {
        Thread thread = new Thread(runnable, "baccarat-scheduler");
        thread.setDaemon(true);
        return thread;
    });

    public GameService(
            RoomRepository roomRepository,
            RoomPlayerRepository roomPlayerRepository,
            UserRepository userRepository,
            GameSettlementService settlementService,
            SimpMessagingTemplate messagingTemplate,
            RoomEventPublisher roomEvents) {
        this.roomRepository = roomRepository;
        this.roomPlayerRepository = roomPlayerRepository;
        this.userRepository = userRepository;
        this.settlementService = settlementService;
        this.messagingTemplate = messagingTemplate;
        this.roomEvents = roomEvents;
    }

    @PreDestroy
    void shutdown() {
        scheduler.shutdownNow();
    }

    /** Games live in memory, so after a restart any room still marked PLAYING is reset. */
    @EventListener(ApplicationReadyEvent.class)
    void resetStaleRooms() {
        for (Room room : roomRepository.findAll()) {
            if ("PLAYING".equals(room.getStatus())) {
                room.setStatus("WAITING");
                roomRepository.save(room);
            }
        }
    }

    // ------------------------------------------------------------ commands

    public GameState startGame(String username, Long roomId, boolean fillBots) {
        Room room = findRoom(roomId);
        if (!room.getHost().getUsername().equals(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the host can start the game");
        }
        if ("FINISHED".equals(room.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room is closed");
        }
        if (loadHumans(roomId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No players in room");
        }

        GameTable table = new GameTable(roomId, fillBots);
        if (tables.putIfAbsent(roomId, table) != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Game already running");
        }

        room.setStatus("PLAYING");
        roomRepository.save(room);
        roomEvents.publish(roomId, "GAME_STARTED", "PLAYING");

        beginRound(table);
        return table.snapshot(System.currentTimeMillis());
    }

    public void stopGame(String username, Long roomId) {
        Room room = findRoom(roomId);
        if (!room.getHost().getUsername().equals(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the host can stop the game");
        }
        stopTable(roomId, "The host ended the game", "WAITING");
    }

    public GameState placeBet(String username, Long roomId, String betType, long amount) {
        GameTable table = requireTable(roomId);
        User user = findUser(username);
        BetType type;
        try {
            type = BetType.valueOf(betType == null ? "" : betType.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown bet type");
        }
        try {
            synchronized (table) {
                table.placeBet(user.getId(), type, amount);
                return broadcast(table);
            }
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    public GameState clearBets(String username, Long roomId) {
        GameTable table = requireTable(roomId);
        User user = findUser(username);
        try {
            synchronized (table) {
                table.clearBets(user.getId());
                return broadcast(table);
            }
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    public GameState markReady(String username, Long roomId) {
        GameTable table = requireTable(roomId);
        User user = findUser(username);
        boolean allReady;
        try {
            synchronized (table) {
                allReady = table.markReady(user.getId());
                if (!allReady) {
                    return broadcast(table);
                }
            }
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        closeRound(table);
        return table.snapshot(System.currentTimeMillis());
    }

    public GameState dealNow(String username, Long roomId) {
        Room room = findRoom(roomId);
        if (!room.getHost().getUsername().equals(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the host can deal early");
        }
        GameTable table = requireTable(roomId);
        if (table.phase() != GameTable.Phase.BETTING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Betting is closed");
        }
        closeRound(table);
        return table.snapshot(System.currentTimeMillis());
    }

    public GameState getState(String username, Long roomId) {
        User user = findUser(username);
        if (!roomPlayerRepository.existsByRoomIdAndUserIdAndLeftAtIsNull(roomId, user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not in this room");
        }
        GameTable table = tables.get(roomId);
        if (table == null) {
            return new GameState(roomId, "NOT_STARTED", 0, 0, 0, System.currentTimeMillis(),
                    GameTable.MIN_BET, GameTable.MAX_BET, 0, List.of(), null, List.of(), "");
        }
        return table.snapshot(System.currentTimeMillis());
    }

    /** Called when someone joins or leaves a room so the table seats stay in sync. */
    public void onMembershipChanged(Long roomId) {
        GameTable table = tables.get(roomId);
        if (table == null) {
            return;
        }
        List<HumanInfo> humans = loadHumans(roomId);
        if (humans.isEmpty()) {
            stopTable(roomId, "All players left", null);
            return;
        }
        Room room = findRoom(roomId);
        table.syncSeats(humans, room.getMaxPlayers());
        broadcast(table);
    }

    // ------------------------------------------------------------ game loop

    private void beginRound(GameTable table) {
        Long roomId = table.roomId();
        if (tables.get(roomId) != table) {
            return;
        }
        try {
            List<HumanInfo> humans = loadHumans(roomId);
            if (humans.isEmpty()) {
                stopTable(roomId, "All players left", "FINISHED");
                return;
            }
            if (table.idleRounds() >= IDLE_ROUND_LIMIT) {
                stopTable(roomId, "Table closed because nobody was betting", "WAITING");
                return;
            }
            table.syncSeats(humans, findRoom(roomId).getMaxPlayers());
            table.beginBetting(System.currentTimeMillis(), betMillis);
            broadcast(table);
            schedule(roomId, () -> closeRound(table), betMillis);
        } catch (Exception e) {
            log.error("Failed to begin round for room {}", roomId, e);
            schedule(roomId, () -> beginRound(table), 3_000);
        }
    }

    private void closeRound(GameTable table) {
        Long roomId = table.roomId();
        if (tables.get(roomId) != table) {
            return;
        }
        try {
            List<SeatResult> results = table.closeBetting(System.currentTimeMillis(), resultMillis);
            if (results == null) {
                return;
            }
            for (SeatResult result : results) {
                if (result.hadBet()) {
                    long chips = settlementService.apply(result.userId(), result.net());
                    table.setChips(result.userId(), chips);
                }
            }
            broadcast(table);
        } catch (Exception e) {
            log.error("Failed to close round for room {}", roomId, e);
        }
        schedule(roomId, () -> beginRound(table), resultMillis);
    }

    private void schedule(Long roomId, Runnable task, long delayMillis) {
        ScheduledFuture<?> future = scheduler.schedule(task, delayMillis, TimeUnit.MILLISECONDS);
        ScheduledFuture<?> previous = timers.put(roomId, future);
        if (previous != null && previous != future) {
            previous.cancel(false);
        }
    }

    private void stopTable(Long roomId, String reason, String roomStatus) {
        GameTable table = tables.remove(roomId);
        if (table == null) {
            return;
        }
        ScheduledFuture<?> timer = timers.remove(roomId);
        if (timer != null) {
            timer.cancel(false);
        }
        table.end(reason);
        broadcast(table);

        if (roomStatus != null) {
            roomRepository.findById(roomId).ifPresent(room -> {
                room.setStatus(roomStatus);
                roomRepository.save(room);
            });
            roomEvents.publish(roomId, "GAME_STOPPED", roomStatus);
        }
    }

    // ------------------------------------------------------------ helpers

    private GameState broadcast(GameTable table) {
        synchronized (table) {
            GameState state = table.snapshot(System.currentTimeMillis());
            messagingTemplate.convertAndSend("/topic/room/" + table.roomId() + "/game", state);
            return state;
        }
    }

    private List<HumanInfo> loadHumans(Long roomId) {
        return roomPlayerRepository.findByRoomIdAndLeftAtIsNull(roomId).stream()
                .map(RoomPlayer::getUser)
                .map(u -> new HumanInfo(
                        u.getId(),
                        u.getUsername(),
                        u.getDisplayName() == null || u.getDisplayName().isBlank()
                                ? u.getUsername()
                                : u.getDisplayName(),
                        u.getChips()))
                .toList();
    }

    private GameTable requireTable(Long roomId) {
        GameTable table = tables.get(roomId);
        if (table == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Game has not started");
        }
        return table;
    }

    private Room findRoom(Long roomId) {
        return roomRepository.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
