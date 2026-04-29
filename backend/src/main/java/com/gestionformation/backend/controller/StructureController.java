package com.gestionformation.backend.controller;

import com.gestionformation.backend.model.Structure;
import com.gestionformation.backend.repository.StructureRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/structures")
public class StructureController {

    private final StructureRepository structureRepository;

    public StructureController(StructureRepository structureRepository) {
        this.structureRepository = structureRepository;
    }

    @GetMapping
    public List<Structure> getAll() {
        return structureRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @PostMapping
    public ResponseEntity<Structure> create(@RequestBody Structure structure) {
        String libelle = normalizeLibelle(structure.getLibelle());
        structureRepository.findByLibelleIgnoreCase(libelle).ifPresent(existing -> {
            throw new RuntimeException("Cette structure existe deja.");
        });

        structure.setId(null);
        structure.setLibelle(libelle);
        return ResponseEntity.ok(structureRepository.save(structure));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Structure> update(@PathVariable Long id, @RequestBody Structure updated) {
        Structure existing = structureRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Structure non trouvee : " + id));
        String libelle = normalizeLibelle(updated.getLibelle());

        structureRepository.findByLibelleIgnoreCase(libelle).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new RuntimeException("Cette structure existe deja.");
            }
        });

        existing.setLibelle(libelle);
        return ResponseEntity.ok(structureRepository.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(@PathVariable Long id) {
        structureRepository.deleteById(id);
        return ResponseEntity.ok("Structure supprimee");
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
