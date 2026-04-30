package com.gestionformation.backend.controller;

import com.gestionformation.backend.model.Employeur;
import com.gestionformation.backend.repository.EmployeurRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/employeurs")
public class EmployeurController {

    private final EmployeurRepository employeurRepository;

    public EmployeurController(EmployeurRepository employeurRepository) {
        this.employeurRepository = employeurRepository;
    }

    @GetMapping
    public List<Employeur> getAll() {
        return employeurRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Employeur employeur) {
        String nomEmployeur = normalizeNomEmployeur(employeur.getNomEmployeur());

        if (nomEmployeur.isBlank()) {
            return ResponseEntity.badRequest().body("Le nom de l'employeur est obligatoire.");
        }

        if (employeurRepository.findByNomEmployeurIgnoreCase(nomEmployeur).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Cet employeur existe deja.");
        }

        employeur.setNomEmployeur(nomEmployeur);
        return ResponseEntity.ok(employeurRepository.save(employeur));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Employeur updated) {
        Employeur existing = employeurRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employeur non trouve : " + id));

        String nomEmployeur = normalizeNomEmployeur(updated.getNomEmployeur());

        if (nomEmployeur.isBlank()) {
            return ResponseEntity.badRequest().body("Le nom de l'employeur est obligatoire.");
        }

        Optional<Employeur> duplicate = employeurRepository.findByNomEmployeurIgnoreCase(nomEmployeur);
        if (duplicate.isPresent() && !duplicate.get().getId().equals(id)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Cet employeur existe deja.");
        }

        existing.setNomEmployeur(nomEmployeur);
        return ResponseEntity.ok(employeurRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(@PathVariable Long id) {
        employeurRepository.deleteById(id);
        return ResponseEntity.ok("Employeur supprime");
    }

    private String normalizeNomEmployeur(String value) {
        return value == null ? "" : value.trim();
    }
}
