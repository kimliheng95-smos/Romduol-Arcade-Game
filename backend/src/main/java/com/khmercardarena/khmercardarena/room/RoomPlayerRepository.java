
package com.khmercardarena.khmercardarena.room;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RoomPlayerRepository extends JpaRepository<RoomPlayer, Long> {

    // Get active players in a room
    List<RoomPlayer> findByRoomIdAndLeftAtIsNull(Long roomId);

    // Count active players
    long countByRoomIdAndLeftAtIsNull(Long roomId);

    // Check if user already joined
    boolean existsByRoomIdAndUserIdAndLeftAtIsNull(
            Long roomId, Long userId);

    // Find active player by room and user
    Optional<RoomPlayer> findByRoomIdAndUserIdAndLeftAtIsNull(
            Long roomId, Long userId);

    // Find all active rooms a user is seated in
    List<RoomPlayer> findByUserIdAndLeftAtIsNull(Long userId);
}
