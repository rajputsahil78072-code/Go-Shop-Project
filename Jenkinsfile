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

        stage('Detect Changed Services') {
            steps {
                withCredentials([
                    sshUserPrivateKey(
                        credentialsId: 'goshop-ec2-ssh',
                        keyFileVariable: 'SSH_KEY',
                        usernameVariable: 'SSH_USER'
                    )
                ]) {
                    script {
                        def state = sh(
                            returnStdout: true,
                            script: '''
                                ssh -i "$SSH_KEY" \
                                    -o BatchMode=yes \
                                    -o StrictHostKeyChecking=yes \
                                    "$SSH_USER@$EC2_HOST" 'bash -s' <<'REMOTE'
set -eu
cd /home/ubuntu/Go-Shop-Project

F=$(sudo docker inspect goshop-frontend --format '{{.Config.Image}}')
B=$(sudo docker inspect goshop-backend --format '{{.Config.Image}}')
F=${F##*:frontend-}
B=${B##*:backend-}

C=$(cat /home/ubuntu/.goshop-deploy-state 2>/dev/null || true)

if [ -z "$C" ] && [ "$F" = 22 ] && [ "$B" = 22 ] &&
   [ "$(git rev-parse --short HEAD)" = 3fff594 ]; then
    C=$(git rev-parse HEAD)
fi

printf '%s %s %s\\n' "$C" "$F" "$B"
REMOTE
                            '''
                        ).trim().tokenize(' ')

                        env.FRONTEND_CHANGED = 'true'
                        env.BACKEND_CHANGED = 'true'
                        env.FRONTEND_IMAGE_TAG = env.BUILD_NUMBER
                        env.BACKEND_IMAGE_TAG = env.BUILD_NUMBER

                        if (state.size() == 3 &&
                            state[0] ==~ /[0-9a-f]{40}/ &&
                            state[1] ==~ /[0-9]+/ &&
                            state[2] ==~ /[0-9]+/) {

                            env.FRONTEND_IMAGE_TAG = state[1]
                            env.BACKEND_IMAGE_TAG = state[2]

                            def base = state[0]

                            if (sh(
                                script: "git cat-file -e ${base}^{commit}",
                                returnStatus: true
                            ) == 0) {
                                def files = sh(
                                    script: "git diff --name-only ${base} HEAD",
                                    returnStdout: true
                                ).trim().readLines()

                                def shared = files.any {
                                    !it.startsWith('frontend/') &&
                                    !it.startsWith('backend/') &&
                                    !it.endsWith('.md')
                                }

                                env.FRONTEND_CHANGED = (
                                    shared || files.any {
                                        it.startsWith('frontend/')
                                    }
                                ).toString()

                                env.BACKEND_CHANGED = (
                                    shared || files.any {
                                        it.startsWith('backend/')
                                    }
                                ).toString()
                            } else {
                                env.FRONTEND_IMAGE_TAG = env.BUILD_NUMBER
                                env.BACKEND_IMAGE_TAG = env.BUILD_NUMBER
                            }
                        }

                        if (env.FRONTEND_CHANGED == 'true') {
                            env.FRONTEND_IMAGE_TAG = env.BUILD_NUMBER
                        }

                        if (env.BACKEND_CHANGED == 'true') {
                            env.BACKEND_IMAGE_TAG = env.BUILD_NUMBER
                        }

                        echo "Frontend changed: ${env.FRONTEND_CHANGED}"
                        echo "Backend changed: ${env.BACKEND_CHANGED}"
                        echo "Frontend tag: ${env.FRONTEND_IMAGE_TAG}"
                        echo "Backend tag: ${env.BACKEND_IMAGE_TAG}"
                    }
                }
            }
        }

        stage('Parallel Application Builds') {
            parallel {
                stage('Frontend Build') {
                    when {
                        expression { env.FRONTEND_CHANGED == 'true' }
                    }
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

                stage('Backend Build') {
                    when {
                        expression { env.BACKEND_CHANGED == 'true' }
                    }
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
            }
        }

        stage('Build and Push Images') {
            when {
                expression {
                    env.FRONTEND_CHANGED == 'true' ||
                    env.BACKEND_CHANGED == 'true'
                }
            }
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
                        set -eu

                        aws ecr get-login-password \
                            --region "$AWS_DEFAULT_REGION" |
                            docker login --username AWS \
                            --password-stdin "$ECR_REGISTRY"

                        if [ "$FRONTEND_CHANGED" = true ]; then
                            IMAGE="$ECR_REGISTRY/$ECR_REPOSITORY:frontend-$FRONTEND_IMAGE_TAG"
                            docker build -t "$IMAGE" ./frontend
                            docker push "$IMAGE"
                        fi

                        if [ "$BACKEND_CHANGED" = true ]; then
                            IMAGE="$ECR_REGISTRY/$ECR_REPOSITORY:backend-$BACKEND_IMAGE_TAG"
                            docker build -t "$IMAGE" ./backend
                            docker push "$IMAGE"
                        fi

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
                            "FRONTEND_IMAGE_TAG='$FRONTEND_IMAGE_TAG' BACKEND_IMAGE_TAG='$BACKEND_IMAGE_TAG' FRONTEND_CHANGED='$FRONTEND_CHANGED' BACKEND_CHANGED='$BACKEND_CHANGED' DEPLOY_COMMIT='$COMMIT' ECR_REGISTRY='$ECR_REGISTRY' AWS_DEFAULT_REGION='$AWS_DEFAULT_REGION' bash -s" <<'REMOTE'
set -eu

cd /home/ubuntu/Go-Shop-Project

if [ -n "$(git status --porcelain)" ]; then
    echo "ERROR: EC2 repository has uncommitted changes"
    exit 1
fi

git fetch origin main

if [ "$(git rev-parse FETCH_HEAD)" != "$DEPLOY_COMMIT" ]; then
    echo "ERROR: main changed during pipeline execution. Run again."
    exit 1
fi

# Invalidate previous state before modifying deployment.
echo INVALID > /home/ubuntu/.goshop-deploy-state

git merge --ff-only "$DEPLOY_COMMIT"

export FRONTEND_IMAGE_TAG BACKEND_IMAGE_TAG

sudo env \
    FRONTEND_IMAGE_TAG="$FRONTEND_IMAGE_TAG" \
    BACKEND_IMAGE_TAG="$BACKEND_IMAGE_TAG" \
    docker compose config --quiet

if [ "$FRONTEND_CHANGED" = true ] || [ "$BACKEND_CHANGED" = true ]; then

    aws ecr get-login-password --region "$AWS_DEFAULT_REGION" |
        sudo docker login --username AWS \
        --password-stdin "$ECR_REGISTRY"

    SERVICES=""

    if [ "$FRONTEND_CHANGED" = true ]; then
        SERVICES="$SERVICES frontend"
    fi

    if [ "$BACKEND_CHANGED" = true ]; then
        SERVICES="$SERVICES backend"
    fi

    sudo env \
        FRONTEND_IMAGE_TAG="$FRONTEND_IMAGE_TAG" \
        BACKEND_IMAGE_TAG="$BACKEND_IMAGE_TAG" \
        docker compose pull $SERVICES

    sudo env \
        FRONTEND_IMAGE_TAG="$FRONTEND_IMAGE_TAG" \
        BACKEND_IMAGE_TAG="$BACKEND_IMAGE_TAG" \
        docker compose up -d --no-build --no-deps $SERVICES
fi

echo "===== WEBSITE HEALTH CHECK ====="

READY=0
for attempt in $(seq 1 12); do
    if curl -fsS --max-time 10 http://localhost/ > /dev/null; then
        READY=1
        break
    fi
    sleep 5
done

if [ "$READY" -ne 1 ]; then
    echo "ERROR: Website health check failed"
    exit 1
fi

echo "===== API HEALTH CHECK ====="

READY=0
for attempt in $(seq 1 18); do
    if curl -fsS --max-time 5 http://localhost/products > /dev/null; then
        READY=1
        break
    fi
    sleep 5
done

if [ "$READY" -ne 1 ]; then
    echo "ERROR: API health check failed"
    exit 1
fi

echo "$DEPLOY_COMMIT" > /home/ubuntu/.goshop-deploy-state

sudo env \
    FRONTEND_IMAGE_TAG="$FRONTEND_IMAGE_TAG" \
    BACKEND_IMAGE_TAG="$BACKEND_IMAGE_TAG" \
    docker compose ps

echo "DEPLOYMENT SUCCESSFUL"
REMOTE
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'GoShop CI/CD pipeline completed successfully.'
        }
        failure {
            echo 'Pipeline failed. Check the failed stage.'
        }
        always {
            echo 'Pipeline execution finished.'
        }
    }
}
