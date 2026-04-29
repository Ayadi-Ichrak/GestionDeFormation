package com.gestionformation.backend.service;

import com.gestionformation.backend.dto.ProfileUpdateRequest;
import com.gestionformation.backend.model.User;
import com.gestionformation.backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public ProfileService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur connecté introuvable"));
    }

    public User updateProfile(String connectedEmail, ProfileUpdateRequest request) {
        User user = findByEmail(connectedEmail);
        String newEmail = request.getEmail() == null ? "" : request.getEmail().trim();
        String newPassword = request.getNewPassword() == null ? "" : request.getNewPassword().trim();

        if (newEmail.isBlank()) {
            throw new RuntimeException("L'email est obligatoire");
        }

        userRepository.findByEmail(newEmail).ifPresent(existing -> {
            if (!existing.getId().equals(user.getId())) {
                throw new RuntimeException("Email déjà utilisé : " + newEmail);
            }
        });

        user.setEmail(newEmail);

        if (!newPassword.isBlank()) {
            String currentPassword = request.getCurrentPassword() == null ? "" : request.getCurrentPassword();

            if (currentPassword.isBlank()) {
                throw new RuntimeException("Le mot de passe actuel est obligatoire");
            }

            if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
                throw new RuntimeException("Mot de passe actuel incorrect");
            }

            user.setPassword(passwordEncoder.encode(newPassword));
        }

        return userRepository.save(user);
    }
}
