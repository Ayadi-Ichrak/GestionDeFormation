package com.gestionformation.backend.service;

import com.gestionformation.backend.dto.PlanificationRequest;
import com.gestionformation.backend.model.*;
import com.gestionformation.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class FormationService {

    private final FormationRepository formationRepository;
    private final FormateurRepository formateurRepository;
    private final DomaineRepository domaineRepository;
    private final ParticipantRepository participantRepository;
    private final EmailNotificationService emailNotificationService;

    public FormationService(FormationRepository formationRepository,
                            FormateurRepository formateurRepository,
                            DomaineRepository domaineRepository,
                            ParticipantRepository participantRepository,
                            EmailNotificationService emailNotificationService) {
        this.formationRepository = formationRepository;
        this.formateurRepository = formateurRepository;
        this.domaineRepository = domaineRepository;
        this.participantRepository = participantRepository;
        this.emailNotificationService = emailNotificationService;
    }

    @Transactional(readOnly = true)
    public List<Formation> findAll() {
        return formationRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Formation findById(Long id) {
        return formationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Formation non trouvee avec l'id : " + id));
    }

    @Transactional
    public Formation save(Formation formation) {
        resolveRelations(formation);
        Formation saved = formationRepository.save(formation);
        emailNotificationService.notifyTrainerAssigned(saved);
        emailNotificationService.notifyParticipantsAssigned(saved, saved.getParticipants());
        return saved;
    }

    @Transactional
    public Formation update(Long id, Formation updated) {
        Formation existing = findById(id);
        Long previousFormateurId = existing.getFormateur() != null ? existing.getFormateur().getId() : null;

        existing.setTitre(updated.getTitre());
        existing.setAnnee(updated.getAnnee());
        existing.setDuree(updated.getDuree());
        existing.setBudget(updated.getBudget());
        existing.setDateDebut(updated.getDateDebut());
        existing.setDateFin(updated.getDateFin());

        if (updated.getFormateur() != null && updated.getFormateur().getId() != null) {
            Formateur formateur = formateurRepository.findById(updated.getFormateur().getId())
                    .orElseThrow(() -> new RuntimeException("Formateur non trouve"));
            existing.setFormateur(formateur);
        } else {
            existing.setFormateur(null);
        }

        if (updated.getDomaine() != null && updated.getDomaine().getId() != null) {
            Domaine domaine = domaineRepository.findById(updated.getDomaine().getId())
                    .orElseThrow(() -> new RuntimeException("Domaine non trouve"));
            existing.setDomaine(domaine);
        } else {
            existing.setDomaine(null);
        }

        Formation saved = formationRepository.save(existing);
        Long newFormateurId = saved.getFormateur() != null ? saved.getFormateur().getId() : null;
        if (newFormateurId != null && !newFormateurId.equals(previousFormateurId)) {
            emailNotificationService.notifyTrainerAssigned(saved);
        }
        return saved;
    }

    @Transactional
    public void delete(Long id) {
        findById(id);
        formationRepository.deleteById(id);
    }

    @Transactional
    public Formation addParticipants(Long formationId, List<Long> participantIds) {
        Formation formation = findById(formationId);
        Set<Participant> toAdd = resolveParticipants(participantIds);
        Set<Long> existingIds = formation.getParticipants().stream()
                .map(Participant::getId)
                .collect(Collectors.toSet());
        Set<Participant> newlyAdded = toAdd.stream()
                .filter(participant -> !existingIds.contains(participant.getId()))
                .collect(Collectors.toSet());

        formation.getParticipants().addAll(toAdd);
        Formation saved = formationRepository.save(formation);
        emailNotificationService.notifyParticipantsAssigned(saved, newlyAdded);
        return saved;
    }

    @Transactional
    public Formation setParticipants(Long formationId, List<Long> participantIds) {
        Formation formation = findById(formationId);
        Set<Long> previousIds = formation.getParticipants().stream()
                .map(Participant::getId)
                .collect(Collectors.toSet());
        Set<Participant> resolvedParticipants = resolveParticipants(participantIds);
        Set<Participant> newlyAdded = resolvedParticipants.stream()
                .filter(participant -> !previousIds.contains(participant.getId()))
                .collect(Collectors.toSet());

        formation.setParticipants(resolvedParticipants);
        Formation saved = formationRepository.save(formation);
        emailNotificationService.notifyParticipantsAssigned(saved, newlyAdded);
        return saved;
    }

    @Transactional
    public Formation removeParticipant(Long formationId, Long participantId) {
        Formation formation = findById(formationId);
        formation.getParticipants().removeIf(p -> p.getId().equals(participantId));
        return formationRepository.save(formation);
    }

    @Transactional
    public Formation assignFormateur(Long formationId, Long formateurId) {
        Formation formation = findById(formationId);
        Long previousFormateurId = formation.getFormateur() != null ? formation.getFormateur().getId() : null;
        Formateur formateur = formateurRepository.findById(formateurId)
                .orElseThrow(() -> new RuntimeException("Formateur non trouve : " + formateurId));

        formation.setFormateur(formateur);
        Formation saved = formationRepository.save(formation);
        if (!formateurId.equals(previousFormateurId)) {
            emailNotificationService.notifyTrainerAssigned(saved);
        }
        return saved;
    }

    @Transactional
    public Formation planifier(Long formationId, PlanificationRequest req) {
        Formation formation = findById(formationId);
        Long previousFormateurId = formation.getFormateur() != null ? formation.getFormateur().getId() : null;
        Set<Long> previousParticipantIds = formation.getParticipants().stream()
                .map(Participant::getId)
                .collect(Collectors.toSet());

        if (req.getFormateurId() != null) {
            Formateur formateur = formateurRepository.findById(req.getFormateurId())
                    .orElseThrow(() -> new RuntimeException("Formateur non trouve : " + req.getFormateurId()));
            formation.setFormateur(formateur);
        }

        if (req.getDateDebut() != null) formation.setDateDebut(req.getDateDebut());
        if (req.getDateFin() != null) formation.setDateFin(req.getDateFin());

        if (formation.getDateDebut() != null && formation.getDateFin() != null
                && formation.getDateFin().isBefore(formation.getDateDebut())) {
            throw new RuntimeException("La date de fin doit etre posterieure a la date de debut");
        }

        Set<Participant> newlyAdded = Set.of();
        if (req.getParticipantIds() != null) {
            Set<Participant> resolvedParticipants = resolveParticipants(req.getParticipantIds());
            newlyAdded = resolvedParticipants.stream()
                    .filter(participant -> !previousParticipantIds.contains(participant.getId()))
                    .collect(Collectors.toSet());
            formation.setParticipants(resolvedParticipants);
        }

        Formation saved = formationRepository.save(formation);
        Long newFormateurId = saved.getFormateur() != null ? saved.getFormateur().getId() : null;
        if (newFormateurId != null && !newFormateurId.equals(previousFormateurId)) {
            emailNotificationService.notifyTrainerAssigned(saved);
        }
        emailNotificationService.notifyParticipantsAssigned(saved, newlyAdded);
        return saved;
    }

    private Set<Participant> resolveParticipants(List<Long> ids) {
        return ids.stream()
                .map(pid -> participantRepository.findById(pid)
                        .orElseThrow(() -> new RuntimeException("Participant non trouve : " + pid)))
                .collect(Collectors.toSet());
    }

    private void resolveRelations(Formation formation) {
        if (formation.getFormateur() != null && formation.getFormateur().getId() != null) {
            Formateur formateur = formateurRepository.findById(formation.getFormateur().getId())
                    .orElseThrow(() -> new RuntimeException("Formateur non trouve"));
            formation.setFormateur(formateur);
        }
        if (formation.getDomaine() != null && formation.getDomaine().getId() != null) {
            Domaine domaine = domaineRepository.findById(formation.getDomaine().getId())
                    .orElseThrow(() -> new RuntimeException("Domaine non trouve"));
            formation.setDomaine(domaine);
        }
    }
}
