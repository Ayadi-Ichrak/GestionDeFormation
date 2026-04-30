package com.gestionformation.backend.controller;

import com.gestionformation.backend.service.EmailNotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/mail")
public class MailTestController {

    private final EmailNotificationService emailNotificationService;

    public MailTestController(EmailNotificationService emailNotificationService) {
        this.emailNotificationService = emailNotificationService;
    }

    @PostMapping("/test")
    public ResponseEntity<String> testMail(@RequestParam String to) {
        return ResponseEntity.ok(emailNotificationService.sendTestEmail(to));
    }
}
