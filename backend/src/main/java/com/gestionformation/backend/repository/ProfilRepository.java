package com.gestionformation.backend.repository;

import com.gestionformation.backend.model.Profil;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProfilRepository extends JpaRepository<Profil, Long> {
    Optional<Profil> findByLibelleIgnoreCase(String libelle);
}
