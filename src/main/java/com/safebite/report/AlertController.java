package com.safebite.report;

import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/alerts")
@CrossOrigin
public class AlertController {
    private final MealReportRepository repository;

    public AlertController(MealReportRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<MealReport> active() {
        return repository.findAll().stream()
            .filter(report -> "ACTIVE".equalsIgnoreCase(report.getAlertStatus()))
            .toList();
    }

    @PutMapping("/{id}/resolve")
    public MealReport resolve(@PathVariable Long id) {
        MealReport report = repository.findById(id).orElseThrow();
        report.setAlertStatus("RESOLVED");
        report.setCaseStatus("RESOLVED");
        report.setInspectedAt(Instant.now());
        return repository.save(report);
    }
}
