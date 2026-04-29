package com.gestionformation.backend.controller;

import com.gestionformation.backend.model.Domaine;
import com.gestionformation.backend.repository.DomaineRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/domaines")
public class DomaineController {
    private final DomaineRepository domaineRepository;

    public DomaineController(DomaineRepository domaineRepository) {
        this.domaineRepository = domaineRepository;
    }

    @GetMapping
    public List<Domaine> getAll() {
        return domaineRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @PostMapping
    public ResponseEntity<Domaine> create(@RequestBody Domaine domaine) {
        String libelle = normalizeLibelle(domaine.getLibelle());
        domaineRepository.findByLibelleIgnoreCase(libelle).ifPresent(existing -> {
            throw new RuntimeException("Ce domaine existe deja.");
        });

        domaine.setId(null);
        domaine.setLibelle(libelle);
        return ResponseEntity.ok(domaineRepository.save(domaine));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Domaine> update(@PathVariable Long id, @RequestBody Domaine updated) {
        Domaine existing = domaineRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Domaine non trouve : " + id));
        String libelle = normalizeLibelle(updated.getLibelle());

        domaineRepository.findByLibelleIgnoreCase(libelle).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new RuntimeException("Ce domaine existe deja.");
            }
        });

        existing.setLibelle(libelle);
        return ResponseEntity.ok(domaineRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(@PathVariable Long id) {
        domaineRepository.deleteById(id);
        return ResponseEntity.ok("Domaine supprime");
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
