# GoShop — E-commerce Platform

A full-stack e-commerce application deployed and maintained as a hands-on **DevOps & Cloud portfolio project** by **Sahil Verma**.

The project demonstrates containerized application deployment, cloud infrastructure hosting, and an automated CI/CD workflow using Jenkins and GitHub. It includes a React frontend, Node.js/Express backend, and MySQL database.

## Project Owner

**Sahil Verma**  
Aspiring DevOps & Cloud Engineer  
GitHub: [@rajputsahil78072-code](https://github.com/rajputsahil78072-code)

## Live Demo

- **Application:** http://3.106.226.249
- **Repository:** https://github.com/rajputsahil78072-code/Go-Shop-Project

> The demo server may be stopped when not being used to keep cloud costs low. The live URL may therefore not always be available.

## Application Features

- Browse the product catalogue
- View product details
- Add products to the shopping cart
- Product categories and product listing
- Responsive React-based user interface
- Backend REST API
- MySQL database with Prisma ORM

> This README documents the features and deployment setup present in this portfolio repository. Optional integrations such as external payment, cloud image storage, or third-party sign-in should not be assumed to be configured in the deployed demo.

## Technology Stack

### Application
- React
- TypeScript
- Node.js
- Express.js
- MySQL 8
- Prisma ORM
- Redux Toolkit
- Tailwind CSS
- Nginx

### DevOps & Cloud
- AWS EC2 — application hosting
- Docker — containerization
- Docker Compose — multi-container orchestration
- Jenkins — CI/CD automation
- GitHub — source code management and webhook trigger
- ngrok — temporary webhook connectivity for the local Jenkins environment

## Architecture

```text
                  Developer
                      |
                      | git push
                      v
                 GitHub (main)
                      |
                      | Webhook
                      v
             Jenkins CI/CD (WSL)
                      |
                      | SSH deployment
                      v
                AWS EC2 Instance
                      |
                Docker Compose
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
       Nginx       Backend       MySQL
      Frontend    Node/Express   Database
          |           |
          +---- REST API
```

## CI/CD Pipeline

The Jenkins pipeline automates the deployment process:

1. Detects changes in the GitHub repository.
2. Connects to the EC2 instance over SSH using Jenkins credentials.
3. Checks the working tree before deployment.
4. Pulls the latest code from the `main` branch.
5. Validates the Docker Compose configuration.
6. Builds and starts application services using Docker Compose.
7. Checks frontend and backend API availability.
8. Reports deployment success or failure in Jenkins.

**Jenkins job:** `GoShop-CI-CD`  
**Pipeline file:** [Jenkinsfile](./Jenkinsfile)

## Run Locally

### Prerequisites

- Git
- Docker Engine
- Docker Compose plugin

### Steps

```bash
git clone https://github.com/rajputsahil78072-code/Go-Shop-Project.git
cd Go-Shop-Project
```

Configure the environment variables required by the root Docker Compose file and backend. Do not commit real passwords, API keys, or private credentials to GitHub.

Start the application:

```bash
docker compose up -d --build
```

Check service status and logs:

```bash
docker compose ps
docker compose logs --tail=100
```

Stop the application:

```bash
docker compose down
```

> To preserve the local database volume, do not use `docker compose down -v` unless you intentionally want to delete the database data.

## Repository Structure

```text
Go-Shop-Project/
├── backend/             # Node.js / Express API
├── frontend/            # React application and Nginx config
├── docker-compose.yml   # Application services
├── Jenkinsfile          # Jenkins CI/CD pipeline
└── README.md
```

## Learning Outcomes

Through this project, I have practiced:

- Building and running multi-container applications
- Configuring Docker Compose services and persistent database storage
- Deploying an application on AWS EC2
- Configuring Nginx as a frontend web server and API reverse proxy
- Automating deployments with Jenkins pipelines
- Integrating GitHub source control with CI/CD triggers
- Managing deployment configuration and application health checks

## Author

**Sahil Verma**  
Aspiring DevOps & Cloud Engineer

- GitHub: [rajputsahil78072-code](https://github.com/rajputsahil78072-code)

---

This repository is maintained as a learning and portfolio project.
Latest CI/CD pipeline trigger verification.
Jenkins automatic trigger test - Fri Dec 18 09:48:18 UTC 2026

Automatic Jenkins trigger verification after SCM checkout update.

## CI/CD Deployment

GoShop uses Jenkins for automated CI/CD.

- Jenkins builds the frontend and backend Docker images.
- Docker images are pushed to Amazon ECR.
- Jenkins deploys updated images to the AWS EC2 instance.
- Docker Compose manages the application containers.

## CI/CD Deployment

GoShop uses Jenkins for automated CI/CD.

- Jenkins builds the frontend and backend Docker images.
- Docker images are pushed to Amazon ECR.
- Jenkins deploys updated images to the AWS EC2 instance.
- Docker Compose manages the application containers.
