# ms_catalog

## Development Environment Instructions

To run the full application stack locally for development, make sure you have Docker and Docker Compose installed.

1. **Start the environment:**
   From the root of the project, run:
   ```bash
   docker-compose up --build
   ```
   Or to run in the background:
   ```bash
   docker-compose up -d --build
   ```

2. **Stop the environment:**
   ```bash
   docker-compose down
   ```

## Services and URLs

Once the environment is up and running, the following services will be available:

* **Frontend:** [http://localhost:3000](http://localhost:3000)
* **Backend:** [http://localhost:8000](http://localhost:8000)
* **Keycloak (Auth):** [http://localhost:8080](http://localhost:8080)
* **PostgreSQL:** `localhost:5432`

## Development Credentials

Use the following credentials to access the different parts of the system in the development environment:

### Application Test User
Use this account to log into the frontend application:
* **Username:** `testadmin`
* **Password:** `admin`

### Keycloak Administration
Use this account to manage Keycloak realms and users:
* **Username:** `admin`
* **Password:** `admin`

### Postgres Database
Use these credentials to connect to the database directly:
* **Username:** `admin`
* **Password:** `admin_password`
* **Database Name:** `catalog_db`
