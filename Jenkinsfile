pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 25, unit: 'MINUTES')
    }

    stages {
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

                        echo "===== CONNECTING TO EC2 ====="

                        ssh -i "$SSH_KEY" \
                            -o BatchMode=yes \
                            -o StrictHostKeyChecking=yes \
                            "$SSH_USER@3.106.226.249" '
                                set -eu

                                cd /home/ubuntu/Go-Shop-Project

                                echo "===== CHECK GIT STATUS ====="

                                if [ -n "$(git status --porcelain)" ]; then
                                    echo "ERROR: Uncommitted changes found."
                                    git status --short
                                    exit 1
                                fi

                                echo "===== PULL LATEST CODE ====="

                                git pull --ff-only origin main

                                echo "===== VALIDATE DOCKER COMPOSE ====="

                                sudo docker compose config --quiet

                                echo "===== BUILD AND DEPLOY ====="

                                sudo docker compose up -d --build

                                echo "===== VERIFY WEBSITE ====="

                                curl -fsS --max-time 10 http://localhost/ > /dev/null

                                echo "Website: HTTP check successful"

                                echo "===== WAIT FOR PRODUCTS API ====="

                                API_READY=0

                                for attempt in $(seq 1 18); do
                                    if curl -fsS --max-time 5 \
                                        http://localhost/products > /dev/null; then
                                        API_READY=1
                                        echo "Products API: HTTP check successful"
                                        break
                                    fi

                                    echo "API not ready yet. Attempt $attempt/18."
                                    sleep 5
                                done

                                if [ "$API_READY" -ne 1 ]; then
                                    echo "ERROR: Products API did not become ready."
                                    sudo docker compose ps
                                    sudo docker compose logs --tail=80 backend
                                    exit 1
                                fi

                                echo "===== FINAL CONTAINER STATUS ====="

                                sudo docker compose ps

                                echo "===== DEPLOYMENT COMPLETED SUCCESSFULLY ====="
                            '
                    '''
                }
            }
        }
    }
}
