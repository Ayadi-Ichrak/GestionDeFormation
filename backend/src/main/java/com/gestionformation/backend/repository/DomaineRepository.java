package com.gestionformation.backend.repository;

import com.gestionformation.backend.model.Domaine;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DomaineRepository extends JpaRepository<Domaine, Long> {
}