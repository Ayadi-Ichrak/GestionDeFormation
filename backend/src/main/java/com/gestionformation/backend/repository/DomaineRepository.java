package com.gestionformation.backend.repository;

import com.gestionformation.backend.model.Domaine;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DomaineRepository extends JpaRepository<Domaine, Long> {
    Optional<Domaine> findByLibelleIgnoreCase(String libelle);
}
