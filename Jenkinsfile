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
                sh 'git log -1 --oneline'
            }
        }

        stage('Test and Build') {
            parallel {
                stage('Frontend') {
                    steps {
                        dir('frontend') {
                            sh '''
                                set -eu
                                npm ci
                                npm run lint
                                npm test --if-present
                                npm run build
                            '''
                        }
                    }
                }

                stage('Backend') {
                    steps {
                        dir('backend') {
                            sh '''
                                set -eu
                                npm ci
                                npx prisma generate
                                npm test --if-present
                                npm run build
                            '''
                        }
                    }
                }
            }
        }

        stage('Build and Push to ECR') {
            steps {
                withCredentials([
                    string(credentialsId: 'goshop-aws-access-key-id',
                           variable: 'AWS_ACCESS_KEY_ID'),
                    string(credentialsId: 'goshop-aws-secret-access-key',
                           variable: 'AWS_SECRET_ACCESS_KEY')
                ]) {
                    sh '''
                        set -eu

                        FRONTEND="$ECR_REGISTRY/$ECR_REPOSITORY:frontend-$BUILD_NUMBER"
                        BACKEND="$ECR_REGISTRY/$ECR_REPOSITORY:backend-$BUILD_NUMBER"

                        aws ecr get-login-password --region "$AWS_DEFAULT_REGION" > .ecr-login
                        docker login --username AWS --password-stdin "$ECR_REGISTRY" < .ecr-login
                        rm -f .ecr-login

                        docker build -t "$FRONTEND" ./frontend
                        docker build -t "$BACKEND" ./backend

                        docker push "$FRONTEND"
                        docker push "$BACKEND"

                        docker logout "$ECR_REGISTRY"
                    '''
                }
            }
        }

        stage('Deploy to EC2') {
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
                        COMMIT=$(git rev-parse HEAD)

                        ssh -i "$SSH_KEY" \
                            -o BatchMode=yes \
                            -o StrictHostKeyChecking=yes \
                            "$SSH_USER@$EC2_HOST" \
                            "BUILD_TAG_NUMBER='$BUILD_NUMBER' DEPLOY_COMMIT='$COMMIT' ECR_REGISTRY='$ECR_REGISTRY' AWS_DEFAULT_REGION='$AWS_DEFAULT_REGION' bash -s" <<'REMOTE'
set -eu
cd /home/ubuntu/Go-Shop-Project

if [ -n "$(git status --porcelain)" ]; then
    echo "ERROR: EC2 repository has uncommitted changes"
    exit 1
fi

git fetch origin main
git merge --ff-only "$DEPLOY_COMMIT"

export FRONTEND_IMAGE_TAG="$BUILD_TAG_NUMBER"
export BACKEND_IMAGE_TAG="$BUILD_TAG_NUMBER"

compose() {
    sudo env \
        FRONTEND_IMAGE_TAG="$FRONTEND_IMAGE_TAG" \
        BACKEND_IMAGE_TAG="$BACKEND_IMAGE_TAG" \
        docker compose "$@"
}

compose config --quiet

aws ecr get-login-password --region "$AWS_DEFAULT_REGION" |
    sudo docker login --username AWS --password-stdin "$ECR_REGISTRY"

compose pull frontend backend
compose up -d --no-build --no-deps backend frontend
compose ps
REMOTE
                    '''
                }
            }
        }

        stage('Health Check') {
            steps {
                sh '''
                    set -eu

                    check_url() {
                        for attempt in $(seq 1 18); do
                            if curl -fsS --max-time 10 "$1" > /dev/null; then
                                echo "PASS: $1"
                                return 0
                            fi
                            sleep 5
                        done
                        echo "FAIL: $1"
                        return 1
                    }

                    check_url "http://$EC2_HOST/"
                    check_url "http://$EC2_HOST/api/products"
                '''
            }
        }
    }

    post {
        success {
            echo 'GoShop: build, deployment and health checks passed.'
        }
        failure {
            echo 'GoShop pipeline failed. Check the failed stage.'
        }
    }
}
