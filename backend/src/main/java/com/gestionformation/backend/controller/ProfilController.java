package com.gestionformation.backend.controller;

import com.gestionformation.backend.model.Profil;
import com.gestionformation.backend.repository.ProfilRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profils")
public class ProfilController {

    private final ProfilRepository profilRepository;

    public ProfilController(ProfilRepository profilRepository) {
        this.profilRepository = profilRepository;
    }

    @GetMapping
    public List<Profil> getAll() {
        return profilRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @PostMapping
    public ResponseEntity<Profil> create(@RequestBody Profil profil) {
        String libelle = normalizeLibelle(profil.getLibelle());
        profilRepository.findByLibelleIgnoreCase(libelle).ifPresent(existing -> {
            throw new RuntimeException("Ce profil existe deja.");
        });

        profil.setId(null);
        profil.setLibelle(libelle);
        return ResponseEntity.ok(profilRepository.save(profil));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Profil> update(@PathVariable Long id, @RequestBody Profil updated) {
        Profil existing = profilRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Profil non trouve : " + id));
        String libelle = normalizeLibelle(updated.getLibelle());

        profilRepository.findByLibelleIgnoreCase(libelle).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new RuntimeException("Ce profil existe deja.");
            }
        });

        existing.setLibelle(libelle);
        return ResponseEntity.ok(profilRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(@PathVariable Long id) {
        profilRepository.deleteById(id);
        return ResponseEntity.ok("Profil supprime");
    }

    private String normalizeLibelle(String libelle) {
        String normalized = libelle == null ? "" : libelle.trim();

        if (normalized.isBlank()) {
            throw new RuntimeException("Le libelle est obligatoire.");
        }

        return normalized;
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntimeException(RuntimeException exception) {
        return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrityException() {
        return ResponseEntity.badRequest().body(Map.of(
                "message",
                "Erreur base de donnees. Si vous avez ajoute des lignes directement en SQL, reinitialisez la sequence des IDs."
        ));
    }
}
