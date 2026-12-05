
package com.khmercardarena.khmercardarena.common;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    @GetMapping("/api/health")
    public String health() {
        return "Khmer Game Arena API is running!";
    }
}
