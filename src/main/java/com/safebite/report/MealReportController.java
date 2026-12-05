package com.safebite.report;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin
public class MealReportController {
    private final MealReportRepository repository;

    public MealReportController(MealReportRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<MealReport> all(@RequestParam(required = false) String school,
                                @RequestParam(required = false) String status,
                                @RequestParam(required = false) String search) {
        return repository.findAll().stream()
            .filter(report -> school == null || school.isBlank() || report.getSchoolName().toLowerCase().contains(school.toLowerCase()))
            .filter(report -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status) || status.equalsIgnoreCase(report.getStatus()))
            .filter(report -> search == null || search.isBlank() ||
                ((report.getSchoolName() + " " + report.getMealName() + " " + report.getDistrict() + " " + report.getReportedBy())
                    .toLowerCase().contains(search.toLowerCase())))
            .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MealReport create(@RequestBody MealReport report) {
        if ("SPOILED".equalsIgnoreCase(report.getStatus())) {
            report.setAlertStatus("ACTIVE");
        } else if ("REVIEW".equalsIgnoreCase(report.getStatus())) {
            report.setAlertStatus("NONE");
        }
        if (report.getCaseStatus() == null) report.setCaseStatus("REPORTED");
        return repository.save(report);
    }

    @PutMapping("/{id}/verify")
    public MealReport verify(@PathVariable Long id) {
        MealReport report = repository.findById(id).orElseThrow();
        report.setCaseStatus("VERIFIED");
        report.setInspectedAt(Instant.now());
        return repository.save(report);
    }

    @GetMapping("/summary")
    public Summary summary() {
        List<MealReport> reports = repository.findAll();
        long safe = reports.stream().filter(r -> "SAFE".equalsIgnoreCase(r.getStatus())).count();
        long spoiled = reports.stream().filter(r -> "SPOILED".equalsIgnoreCase(r.getStatus())).count();
        long underReview = reports.stream().filter(r -> "REVIEW".equalsIgnoreCase(r.getStatus())).count();
        long unresolved = reports.stream().filter(r -> "ACTIVE".equalsIgnoreCase(r.getAlertStatus()) || "REPORTED".equalsIgnoreCase(r.getCaseStatus())).count();
        long activeAlerts = reports.stream().filter(r -> "ACTIVE".equalsIgnoreCase(r.getAlertStatus())).count();
        return new Summary(reports.size(), safe, spoiled, underReview, unresolved, activeAlerts);
    }

    public record Summary(long total, long safe, long spoiled, long underReview, long unresolved, long activeAlerts) {}
}
