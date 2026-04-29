package com.gestionformation.backend.repository;

import com.gestionformation.backend.model.Structure;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StructureRepository extends JpaRepository<Structure, Long> {
    Optional<Structure> findByLibelleIgnoreCase(String libelle);
}
