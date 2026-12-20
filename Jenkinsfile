
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 60, unit: 'MINUTES')
        skipDefaultCheckout(true)
    }

    environment {
        AWS_DEFAULT_REGION = 'ap-southeast-2'
        EC2_HOST = '3.107.193.154'
        ECR_REGISTRY = '094528137108.dkr.ecr.ap-southeast-2.amazonaws.com'
        ECR_REPOSITORY = 'goshop'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm

                sh '''
                    set -e
                    echo "===== SOURCE CODE ====="
                    git log -1 --oneline
                    node --version
                    npm --version
                    docker version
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
                sh '''
                    set -e
                    npm ci
                '''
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

        stage('Build and Push Docker Images to ECR') {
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

                        IMAGE_TAG="${BUILD_NUMBER}"

                        FRONTEND_IMAGE="${ECR_REGISTRY}/${ECR_REPOSITORY}:frontend-${IMAGE_TAG}"
                        BACKEND_IMAGE="${ECR_REGISTRY}/${ECR_REPOSITORY}:backend-${IMAGE_TAG}"

                        echo "===== LOGIN TO AWS ECR ====="

                        aws ecr get-login-password \
                            --region "$AWS_DEFAULT_REGION" \
                            | docker login \
                                --username AWS \
                                --password-stdin "$ECR_REGISTRY"

                        echo "===== BUILD FRONTEND IMAGE ====="
                        docker build \
                            -t "$FRONTEND_IMAGE" \
                            ./frontend

                        echo "===== BUILD BACKEND IMAGE ====="
                        docker build \
                            -t "$BACKEND_IMAGE" \
                            ./backend

                        echo "===== PUSH FRONTEND IMAGE ====="
                        docker push "$FRONTEND_IMAGE"

                        echo "===== PUSH BACKEND IMAGE ====="
                        docker push "$BACKEND_IMAGE"

                        echo "===== ECR PUSH COMPLETED ====="
                        echo "Image tag: $IMAGE_TAG"

                        docker logout "$ECR_REGISTRY"
                    '''
                }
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

                        IMAGE_TAG="${BUILD_NUMBER}"

                        echo "===== EC2 DEPLOYMENT ====="
                        echo "EC2 IP: $EC2_HOST"
                        echo "Image tag: $IMAGE_TAG"

                        ssh -i "$SSH_KEY" \
                            -o BatchMode=yes \
                            -o StrictHostKeyChecking=yes \
                            "$SSH_USER@$EC2_HOST" \
                            "IMAGE_TAG='$IMAGE_TAG' ECR_REGISTRY='$ECR_REGISTRY' AWS_DEFAULT_REGION='$AWS_DEFAULT_REGION' bash -s" <<'REMOTE'

                        set -eu

                        cd /home/ubuntu/Go-Shop-Project

                        echo "===== CHECKING GIT STATUS ====="

                        if [ -n "$(git status --porcelain)" ]; then
                            echo "ERROR: EC2 has uncommitted changes"
                            exit 1
                        fi

                        echo "===== PULLING LATEST CODE ====="
                        git pull --ff-only origin main

                        echo "===== VALIDATING DOCKER COMPOSE ====="
                        sudo env IMAGE_TAG="$IMAGE_TAG" docker compose config --quiet

                        echo "===== LOGIN TO ECR USING EC2 ROLE ====="
                        aws ecr get-login-password \
                            --region "$AWS_DEFAULT_REGION" \
                            | sudo docker login \
                                --username AWS \
                                --password-stdin "$ECR_REGISTRY"

                        echo "===== PULLING APPLICATION IMAGES ====="
                        sudo env IMAGE_TAG="$IMAGE_TAG" docker compose pull

                        echo "===== DEPLOYING APPLICATION ====="
                        sudo env IMAGE_TAG="$IMAGE_TAG" docker compose up -d --no-build

                        echo "===== WEBSITE HEALTH CHECK ====="

                        WEBSITE_READY=0

                        for attempt in $(seq 1 12); do
                            if curl -fsS --max-time 10 http://localhost/ > /dev/null; then
                                WEBSITE_READY=1
                                break
                            fi
                            sleep 5
                        done

                        if [ "$WEBSITE_READY" -ne 1 ]; then
                            sudo env IMAGE_TAG="$IMAGE_TAG" docker compose ps
                            sudo docker compose logs --tail=80 frontend
                            exit 1
                        fi

                        echo "===== API HEALTH CHECK ====="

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
                            sudo env IMAGE_TAG="$IMAGE_TAG" docker compose ps
                            sudo docker compose logs --tail=80 backend
                            exit 1
                        fi

                        echo "===== CONTAINER STATUS ====="
                        sudo env IMAGE_TAG="$IMAGE_TAG" docker compose ps

                        echo "DEPLOYMENT SUCCESSFUL"

                        REMOTE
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

        always {
            echo 'GoShop CI/CD Pipeline execution finished.'
        }
    }
}
