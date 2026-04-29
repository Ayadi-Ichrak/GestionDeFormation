package com.gestionformation.backend.dto;

import com.gestionformation.backend.model.User;

import java.util.List;

public class ProfileResponse {
    private Long id;
    private String email;
    private List<String> roles;
    private String token;

    public ProfileResponse() {}

    public ProfileResponse(User user, String token) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.roles = user.getRoles().stream()
                .map(role -> role.getName())
                .toList();
        this.token = token;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public List<String> getRoles() { return roles; }
    public void setRoles(List<String> roles) { this.roles = roles; }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
}
