package com.gestionformation.backend.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    public SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of(
                "http://localhost:*",
                "http://127.0.0.1:*"
        ));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth

                        // ✅ Auth publique
                        .requestMatchers("/api/auth/**").permitAll()

                        .requestMatchers("/api/profile/**").authenticated()

                        // ✅ Gestion users — ADMIN uniquement
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // ✅ Stats — RESPONSABLE et ADMIN
                        .requestMatchers("/api/stats/**").hasAnyRole("RESPONSABLE", "ADMIN")

                        // ✅ Tables secondaires — lecture USER/RESPONSABLE/ADMIN, écriture ADMIN
                        .requestMatchers(HttpMethod.GET, "/api/domaines/**").hasAnyRole("USER", "RESPONSABLE", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/profils/**").hasAnyRole("USER", "RESPONSABLE", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/structures/**").hasAnyRole("USER", "RESPONSABLE", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/employeurs/**").hasAnyRole("USER", "RESPONSABLE", "ADMIN")
                        .requestMatchers("/api/domaines/**").hasRole("ADMIN")
                        .requestMatchers("/api/profils/**").hasRole("ADMIN")
                        .requestMatchers("/api/structures/**").hasRole("ADMIN")
                        .requestMatchers("/api/employeurs/**").hasRole("ADMIN")

                        // ✅ Formations, Formateurs, Participants — USER, RESPONSABLE et ADMIN
                        .requestMatchers("/api/formations/**").hasAnyRole("USER", "RESPONSABLE", "ADMIN")
                        .requestMatchers("/api/formateurs/**").hasAnyRole("USER", "RESPONSABLE", "ADMIN")
                        .requestMatchers("/api/participants/**").hasAnyRole("USER", "RESPONSABLE", "ADMIN")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtFilter,
                        org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
