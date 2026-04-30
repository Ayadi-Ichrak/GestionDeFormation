package com.gestionformation.backend.service;

import com.gestionformation.backend.dto.CreateUserRequest;
import com.gestionformation.backend.dto.UserCreationResponse;
import com.gestionformation.backend.model.Role;
import com.gestionformation.backend.model.User;
import com.gestionformation.backend.repository.RoleRepository;
import com.gestionformation.backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.List;
import java.util.Set;

@Service
public class UserService {

    private static final String PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailNotificationService emailNotificationService;

    public UserService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       EmailNotificationService emailNotificationService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailNotificationService = emailNotificationService;
    }

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouve : " + id));
    }

    public UserCreationResponse create(CreateUserRequest request) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim();
        if (email.isBlank()) {
            throw new RuntimeException("Email obligatoire");
        }

        if (userRepository.findByEmail(email).isPresent()) {
            throw new RuntimeException("Email deja utilise : " + email);
        }

        String roleName = request.getRole() != null ? request.getRole() : "ROLE_USER";
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new RuntimeException("Role non trouve : " + roleName));

        boolean generatedPassword = request.getPassword() == null || request.getPassword().isBlank();
        String rawPassword = request.getPassword();
        if (generatedPassword) {
            rawPassword = generatePassword();
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRoles(Set.of(role));

        User saved = userRepository.save(user);
        String mailStatus = emailNotificationService.notifyUserCreated(saved.getEmail(), rawPassword, roleLabel(roleName));
        boolean mailSent = mailStatus != null && mailStatus.startsWith("Email envoye");
        String visiblePassword = generatedPassword && !mailSent ? rawPassword : null;

        return new UserCreationResponse(saved, mailStatus, mailSent, visiblePassword);
    }

    public User update(Long id, CreateUserRequest request) {
        User existing = findById(id);

        String email = request.getEmail() == null ? "" : request.getEmail().trim();
        if (email.isBlank()) {
            throw new RuntimeException("Email obligatoire");
        }

        userRepository.findByEmail(email).ifPresent(user -> {
            if (!user.getId().equals(id)) {
                throw new RuntimeException("Email deja utilise : " + email);
            }
        });

        existing.setEmail(email);

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            existing.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        if (request.getRole() != null) {
            Role role = roleRepository.findByName(request.getRole())
                    .orElseThrow(() -> new RuntimeException("Role non trouve : " + request.getRole()));
            existing.setRoles(Set.of(role));
        }

        return userRepository.save(existing);
    }

    public User updateRole(Long id, String roleName) {
        User user = findById(id);
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new RuntimeException("Role non trouve : " + roleName));
        user.setRoles(Set.of(role));
        return userRepository.save(user);
    }

    public void delete(Long id) {
        findById(id);
        userRepository.deleteById(id);
    }

    private String generatePassword() {
        StringBuilder password = new StringBuilder();
        for (int index = 0; index < 12; index++) {
            password.append(PASSWORD_CHARS.charAt(RANDOM.nextInt(PASSWORD_CHARS.length())));
        }
        return password.toString();
    }

    private String roleLabel(String roleName) {
        if ("ROLE_ADMIN".equals(roleName)) {
            return "Administrateur";
        }

        if ("ROLE_RESPONSABLE".equals(roleName)) {
            return "Responsable";
        }

        return "Utilisateur";
    }
}
