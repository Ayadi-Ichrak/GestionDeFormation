package com.gestionformation.backend.service;

import com.gestionformation.backend.model.Formateur;
import com.gestionformation.backend.model.Formation;
import com.gestionformation.backend.model.Participant;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.format.DateTimeFormatter;
import java.util.Collection;

@Service
public class EmailNotificationService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${spring.mail.username:no-reply@formation.local}")
    private String fromAddress;

    @Value("${app.frontend.login-url:http://localhost:5173/login}")
    private String loginUrl;

    public EmailNotificationService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public void notifyTrainerAssigned(Formation formation) {
        Formateur formateur = formation.getFormateur();

        if (formateur == null || isBlank(formateur.getEmail())) {
            return;
        }

        sendEmail(
                formateur.getEmail(),
                "Nouvelle formation affectee : " + safe(formation.getTitre()),
                buildTrainerMessage(formation, formateur)
        );
    }

    public void notifyParticipantsAssigned(Formation formation, Collection<Participant> participants) {
        if (participants == null || participants.isEmpty()) {
            return;
        }

        participants.stream()
                .filter(participant -> !isBlank(participant.getEmail()))
                .forEach(participant -> sendEmail(
                        participant.getEmail(),
                        "Inscription a une formation : " + safe(formation.getTitre()),
                        buildParticipantMessage(formation, participant)
                ));
    }

    public String notifyUserCreated(String email, String rawPassword, String roleLabel) {
        if (isBlank(email) || isBlank(rawPassword)) {
            return "Email ou mot de passe manquant.";
        }

        return sendEmail(
                email,
                "Votre compte Excellent Training",
                buildUserAccountMessage(email, rawPassword, roleLabel)
        );
    }

    public String sendTestEmail(String to) {
        if (isBlank(to)) {
            return "Adresse email de destination obligatoire.";
        }

        return sendEmail(
                to,
                "Test email Excellent Training",
                "Bonjour,\n\nCeci est un email de test envoye par Excellent Training.\n\nSi vous le recevez, la configuration SMTP fonctionne."
        );
    }

    private String sendEmail(String to, String subject, String text) {
        if (!mailEnabled) {
            String result = "[MAIL DESACTIVE] A: " + to + " | Sujet: " + subject;
            System.out.println(result);
            return result;
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            String result = "[MAIL NON CONFIGURE] A: " + to + " | Sujet: " + subject;
            System.out.println(result);
            return result;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            if (StringUtils.hasText(fromAddress)) {
                message.setFrom(fromAddress.trim());
            }
            message.setTo(to);
            message.setSubject(subject);
            message.setText(text);
            mailSender.send(message);
            return "Email envoye vers " + to;
        } catch (Exception ex) {
            String result = "Erreur d'envoi mail vers " + to + " : "
                    + ex.getClass().getSimpleName() + " - " + ex.getMessage();
            System.err.println(result);
            return result;
        }
    }

    private String buildTrainerMessage(Formation formation, Formateur formateur) {
        return "Bonjour " + fullName(formateur.getPrenom(), formateur.getNom()) + ",\n\n"
                + "Vous avez ete associe a une formation.\n\n"
                + formationDetails(formation)
                + "\nMerci de consulter votre planning.\n\n"
                + "Excellent Training";
    }

    private String buildParticipantMessage(Formation formation, Participant participant) {
        return "Bonjour " + fullName(participant.getPrenom(), participant.getNom()) + ",\n\n"
                + "Vous avez ete inscrit a une formation.\n\n"
                + formationDetails(formation)
                + "\nMerci de prendre vos dispositions pour participer a cette session.\n\n"
                + "Excellent Training";
    }

    private String buildUserAccountMessage(String email, String rawPassword, String roleLabel) {
        return "Bonjour,\n\n"
                + "Un compte Excellent Training vient d'etre cree pour vous.\n\n"
                + "Email : " + email + "\n"
                + "Mot de passe : " + rawPassword + "\n"
                + "Role : " + roleLabel + "\n"
                + "Lien de connexion : " + loginUrl + "\n\n"
                + "Pour votre securite, changez ce mot de passe apres votre premiere connexion.\n\n"
                + "Excellent Training";
    }

    private String formationDetails(Formation formation) {
        String formateur = formation.getFormateur() == null
                ? "-"
                : fullName(formation.getFormateur().getPrenom(), formation.getFormateur().getNom());

        String participants = formation.getParticipants() == null
                ? "0"
                : String.valueOf(formation.getParticipants().size());

        return "Titre : " + safe(formation.getTitre()) + "\n"
                + "Domaine : " + (formation.getDomaine() != null ? safe(formation.getDomaine().getLibelle()) : "-") + "\n"
                + "Annee : " + (formation.getAnnee() != null ? formation.getAnnee() : "-") + "\n"
                + "Date debut : " + formatDate(formation.getDateDebut()) + "\n"
                + "Date fin : " + formatDate(formation.getDateFin()) + "\n"
                + "Duree : " + formation.getDuree() + " jour(s)\n"
                + "Budget : " + formation.getBudget() + "\n"
                + "Formateur : " + formateur + "\n"
                + "Participants inscrits : " + participants + "\n";
    }

    private String formatDate(java.time.LocalDate date) {
        return date == null ? "-" : date.format(DATE_FORMATTER);
    }

    private String fullName(String prenom, String nom) {
        String value = (safe(prenom) + " " + safe(nom)).trim();
        return value.isBlank() ? "Utilisateur" : value;
    }

    private String safe(String value) {
        return value == null ? "" : value;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
