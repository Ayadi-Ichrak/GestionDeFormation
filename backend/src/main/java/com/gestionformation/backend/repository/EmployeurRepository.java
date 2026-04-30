package com.gestionformation.backend.repository;

import com.gestionformation.backend.model.Employeur;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EmployeurRepository extends JpaRepository<Employeur, Long> {
    Optional<Employeur> findByNomEmployeurIgnoreCase(String nomEmployeur);
}
