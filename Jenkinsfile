pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
        skipDefaultCheckout(true)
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
                        export AWS_DEFAULT_REGION="ap-southeast-2"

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
                    ),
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
                        set -eu

                        export AWS_DEFAULT_REGION="ap-southeast-2"

                        echo "===== FETCHING EC2 PUBLIC IP ====="

                        EC2_HOST=$(aws ec2 describe-instances \
                            --instance-ids i-05a895df8551b7bea \
                            --region "$AWS_DEFAULT_REGION" \
                            --query "Reservations[0].Instances[0].PublicIpAddress" \
                            --output text)

                        if [ -z "$EC2_HOST" ] || [ "$EC2_HOST" = "None" ]; then
                            echo "ERROR: EC2 public IP not found"
                            exit 1
                        fi

                        echo "Current EC2 IP: $EC2_HOST"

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

                                git pull --ff-only origin main

                                sudo docker compose config --quiet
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
