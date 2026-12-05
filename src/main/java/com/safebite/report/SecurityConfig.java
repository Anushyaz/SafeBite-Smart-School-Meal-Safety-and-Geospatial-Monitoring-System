package com.safebite.report;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/index.html", "/styles.css", "/app.js", "/h2-console/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/reports/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/reports").hasAnyRole("SCHOOL_STAFF", "ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/reports/**").hasAnyRole("OFFICIAL", "ADMIN")
                .anyRequest().permitAll())
            .headers(headers -> headers.frameOptions(frame -> frame.disable()))
            .httpBasic(Customizer.withDefaults());
        return http.build();
    }

    @Bean
    UserDetailsService userDetailsService(
            @Value("${SAFEBITE_ADMIN_USERNAME}") String adminUsername,
            @Value("${SAFEBITE_ADMIN_PASSWORD}") String adminPassword,
            @Value("${SAFEBITE_STAFF_USERNAME}") String staffUsername,
            @Value("${SAFEBITE_STAFF_PASSWORD}") String staffPassword,
            @Value("${SAFEBITE_OFFICIAL_USERNAME}") String officialUsername,
            @Value("${SAFEBITE_OFFICIAL_PASSWORD}") String officialPassword) {
        UserDetails admin = User.withUsername(adminUsername).password("{noop}" + adminPassword).roles("ADMIN").build();
        UserDetails staff = User.withUsername(staffUsername).password("{noop}" + staffPassword).roles("SCHOOL_STAFF").build();
        UserDetails official = User.withUsername(officialUsername).password("{noop}" + officialPassword).roles("OFFICIAL").build();
        return new InMemoryUserDetailsManager(admin, staff, official);
    }
}
