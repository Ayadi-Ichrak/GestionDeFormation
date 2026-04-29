package com.gestionformation.backend.controller;

import com.gestionformation.backend.dto.ProfileResponse;
import com.gestionformation.backend.dto.ProfileUpdateRequest;
import com.gestionformation.backend.model.User;
import com.gestionformation.backend.security.JwtUtils;
import com.gestionformation.backend.service.ProfileService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;
    private final JwtUtils jwtUtils;

    public ProfileController(ProfileService profileService, JwtUtils jwtUtils) {
        this.profileService = profileService;
        this.jwtUtils = jwtUtils;
    }

    @GetMapping
    public ResponseEntity<ProfileResponse> getProfile(Principal principal) {
        User user = profileService.findByEmail(principal.getName());
        return ResponseEntity.ok(new ProfileResponse(user, null));
    }

    @PutMapping
    public ResponseEntity<ProfileResponse> updateProfile(
            Principal principal,
            @RequestBody ProfileUpdateRequest request
    ) {
        User updated = profileService.updateProfile(principal.getName(), request);
        String token = jwtUtils.generateToken(updated);
        return ResponseEntity.ok(new ProfileResponse(updated, token));
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleProfileException(RuntimeException exception) {
        return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
    }
}
