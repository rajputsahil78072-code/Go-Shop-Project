
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
        skipDefaultCheckout(true)
    }

    environment {
        AWS_DEFAULT_REGION = 'ap-southeast-2'
        EC2_HOST = '3.107.193.154'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh '''
                    echo "===== SOURCE CODE ====="
                    git log -1 --oneline
                    node --version
                    npm --version
                '''
            }
        }

        stage('Verify AWS Credentials') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'goshop-aws-access-key-id',
                        variable: 'AWS_ACCESS_KEY_ID'
                    ),
                    string(
                        credentialsId: 'goshop-aws-secret-access-key',
                        variable: 'AWS_SECRET_ACCESS_KEY'
                    )
                ]) {
                    sh '''
                        set -e
                        echo "===== VERIFYING AWS IDENTITY ====="
                        aws sts get-caller-identity
                        echo "AWS CREDENTIALS VERIFIED"
                    '''
                }
            }
        }

        stage('Install Root Tooling') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Frontend Lint and Build') {
            steps {
                dir('frontend') {
                    sh '''
                        set -e
                        npm ci
                        npm run lint
                        npm run build
                    '''
                }
            }
        }

        stage('Backend TypeScript Build') {
            steps {
                dir('backend') {
                    sh '''
                        set -e
                        npm ci
                        npm run build
                    '''
                }
            }
        }

        stage('Dependency Security Audit') {
            steps {
                sh '''
                    echo "===== FRONTEND SECURITY AUDIT ====="
                    cd frontend
                    npm audit --audit-level=high || true

                    echo "===== BACKEND SECURITY AUDIT ====="
                    cd ../backend
                    npm audit --audit-level=high || true
                '''
            }
        }

        stage('Deploy GoShop to EC2') {
            steps {
                withCredentials([
                    sshUserPrivateKey(
                        credentialsId: 'goshop-ec2-ssh',
                        keyFileVariable: 'SSH_KEY',
                        usernameVariable: 'SSH_USER'
                    )
                ]) {
                    sh '''
                        set -eu

                        echo "===== EC2 DEPLOYMENT ====="
                        echo "EC2 IP: $EC2_HOST"

                        ssh -i "$SSH_KEY" \
                            -o BatchMode=yes \
                            -o StrictHostKeyChecking=yes \
                            "$SSH_USER@$EC2_HOST" '
                                set -eu
                                cd /home/ubuntu/Go-Shop-Project

                                if [ -n "$(git status --porcelain)" ]; then
                                    echo "ERROR: EC2 has uncommitted changes"
                                    exit 1
                                fi

                                echo "===== PULLING LATEST CODE ====="
                                git pull --ff-only origin main

                                echo "===== VALIDATING DOCKER COMPOSE ====="
                                sudo docker compose config --quiet

                                echo "===== DEPLOYING APPLICATION ====="
                                sudo docker compose up -d --build

                                echo "===== WEBSITE HEALTH ====="
                                curl -fsS --max-time 10 http://localhost/ > /dev/null

                                echo "===== API HEALTH ====="
                                API_READY=0

                                for attempt in $(seq 1 18); do
                                    if curl -fsS --max-time 5 \
                                        http://localhost/products > /dev/null; then
                                        API_READY=1
                                        break
                                    fi
                                    sleep 5
                                done

                                if [ "$API_READY" -ne 1 ]; then
                                    sudo docker compose ps
                                    sudo docker compose logs --tail=80 backend
                                    exit 1
                                fi

                                echo "===== CONTAINER STATUS ====="
                                sudo docker compose ps

                                echo "DEPLOYMENT SUCCESSFUL"
                            '
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'GoShop CI/CD Pipeline completed successfully.'
        }

        failure {
            echo 'GoShop CI/CD Pipeline failed. Check the failed stage.'
        }
    }
}
