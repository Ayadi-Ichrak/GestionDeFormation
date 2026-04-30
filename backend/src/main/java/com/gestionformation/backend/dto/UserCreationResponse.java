package com.gestionformation.backend.dto;

import com.gestionformation.backend.model.User;

public class UserCreationResponse {

    private User user;
    private String mailStatus;
    private boolean mailSent;
    private String generatedPassword;

    public UserCreationResponse(User user, String mailStatus, boolean mailSent, String generatedPassword) {
        this.user = user;
        this.mailStatus = mailStatus;
        this.mailSent = mailSent;
        this.generatedPassword = generatedPassword;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getMailStatus() {
        return mailStatus;
    }

    public void setMailStatus(String mailStatus) {
        this.mailStatus = mailStatus;
    }

    public boolean isMailSent() {
        return mailSent;
    }

    public void setMailSent(boolean mailSent) {
        this.mailSent = mailSent;
    }

    public String getGeneratedPassword() {
        return generatedPassword;
    }

    public void setGeneratedPassword(String generatedPassword) {
        this.generatedPassword = generatedPassword;
    }
}
