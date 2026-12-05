# SafeBite

A school meal safety monitoring application with REST APIs and a geospatial dashboard.

## Technology

- Java 17
- Spring Boot
- Spring Data JPA
- H2 or MySQL
- Leaflet
- HTML, CSS, JavaScript

## Run

Set database and role credentials as environment variables, then start the application:

```powershell
mvn clean spring-boot:run
```

Open `http://localhost:8080`.

## Database

H2 is used by default. To use MySQL:

```properties
DB_URL=jdbc:mysql://localhost:3306/safebite
DB_USERNAME=<database-user>
DB_PASSWORD=<database-password>
DB_DRIVER=com.mysql.cj.jdbc.Driver
```

## Authentication

Role credentials are read from environment variables:

- `SAFEBITE_ADMIN_USERNAME` / `SAFEBITE_ADMIN_PASSWORD`
- `SAFEBITE_STAFF_USERNAME` / `SAFEBITE_STAFF_PASSWORD`
- `SAFEBITE_OFFICIAL_USERNAME` / `SAFEBITE_OFFICIAL_PASSWORD`

## API

- `GET /api/reports`
- `POST /api/reports`
- `GET /api/reports/summary`
- `PUT /api/reports/{id}/verify`
- `GET /api/alerts`
- `PUT /api/alerts/{id}/resolve`
