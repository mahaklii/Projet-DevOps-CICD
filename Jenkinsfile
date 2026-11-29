pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        APP_IMAGE = 'task-manager:ci-node22'
        CONTAINER_NAME = 'task-manager-ci-test'
        APP_PORT = '3002'
    }

    stages {

        stage('1 - Checkout') {
            steps {
                checkout scm
            }
        }

        stage('2 - Setup') {
            steps {
                bat 'node --version'
                bat 'npm --version'
                bat 'docker --version'
                bat 'npm ci'
                bat 'if not exist artifacts mkdir artifacts'

                script {
                    if (env.CHANGE_ID) {
                        env.CONTAINER_NAME = 'task-manager-pr-test'
                        env.APP_PORT = '3002'
                        env.APP_IMAGE = 'task-manager:ci-node22'
                    } else if (env.TAG_NAME) {
                        env.CONTAINER_NAME = 'task-manager-release-test'
                        env.APP_PORT = '3004'
                        env.APP_IMAGE = 'task-manager:ci-node22'
                    } else if (env.BRANCH_NAME == 'dev') {
                        env.CONTAINER_NAME = 'task-manager-dev-test'
                        env.APP_PORT = '3003'
                        env.APP_IMAGE = 'task-manager:ci-node22'
                    } else {
                        error('Unsupported branch or tag')
                    }
                }
            }
        }

        stage('3 - Parallel Builds') {
            parallel {
                stage('Build Node 22') {
                    steps {
                        bat 'docker build --build-arg NODE_VERSION=22 -t task-manager:ci-node22 .'
                    }
                }

                stage('Build Node 24') {
                    steps {
                        bat 'docker build --build-arg NODE_VERSION=24 -t task-manager:ci-node24 .'
                    }
                }
            }
        }

        stage('4 - Run Docker') {
            steps {
                script {
                    bat(
                        returnStatus: true,
                        script: 'docker rm -f %CONTAINER_NAME% 2>NUL'
                    )

                    bat 'docker run -d --name %CONTAINER_NAME% -p %APP_PORT%:3000 %APP_IMAGE%'
                }
            }
        }

        stage('5 - Smoke Test') {
            steps {
                bat 'powershell -NoProfile -Command "Start-Sleep -Seconds 10"'

                script {
                    def result = bat(
                        returnStatus: true,
                        script: 'set PORT=%APP_PORT% && npm test > artifacts\\smoke-test.txt 2>&1'
                    )

                    bat 'type artifacts\\smoke-test.txt'

                    if (result != 0) {
                        error('SMOKE TEST FAILED')
                    }
                }
            }
        }

        stage('6 - Docker Hub Push') {
            when {
                anyOf {
                    branch 'dev'
                    buildingTag()
                }
            }

            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'taskmanager-dockerhub',
                        usernameVariable: 'DOCKERHUB_USER',
                        passwordVariable: 'DOCKERHUB_TOKEN'
                    )
                ]) {
                    bat 'powershell -NoProfile -Command "$env:DOCKERHUB_TOKEN | docker login -u $env:DOCKERHUB_USER --password-stdin"'

                    bat 'docker tag task-manager:ci-node22 mahaklii/task-manager:build-%BUILD_NUMBER%'
                    bat 'docker tag task-manager:ci-node24 mahaklii/task-manager:node24-build-%BUILD_NUMBER%'

                    bat 'docker push mahaklii/task-manager:build-%BUILD_NUMBER%'
                    bat 'docker push mahaklii/task-manager:node24-build-%BUILD_NUMBER%'

                    script {
                        if (env.BRANCH_NAME == 'dev') {
                            bat 'docker tag task-manager:ci-node22 mahaklii/task-manager:latest'
                            bat 'docker push mahaklii/task-manager:latest'
                        }
                    }

                    bat 'docker logout'
                }
            }
        }

        stage('7 - Deployment') {
            when {
                branch 'dev'
            }

            steps {
                bat 'docker pull mahaklii/task-manager:latest'

                script {
                    bat(
                        returnStatus: true,
                        script: 'docker rm -f task-manager-deploy 2>NUL'
                    )

                    bat 'docker run -d --name task-manager-deploy -p 3000:3000 --restart unless-stopped mahaklii/task-manager:latest'
                }
            }
        }

        stage('8 - Verify Deployment') {
            when {
                branch 'dev'
            }

            steps {
                bat 'powershell -NoProfile -Command "Start-Sleep -Seconds 10"'

                script {
                    def result = bat(
                        returnStatus: true,
                        script: 'set PORT=3000 && npm test'
                    )

                    if (result != 0) {
                        error('DEPLOYMENT TEST FAILED')
                    }
                }

                echo 'DEPLOYMENT: SUCCESS'
            }
        }

        stage('9 - Archive Artifacts') {
            steps {
                script {
                    writeFile(
                        file: 'artifacts/pipeline-report.txt',
                        text: """Task Manager CI/CD Pipeline
Build: ${env.BUILD_NUMBER}
Branch: ${env.BRANCH_NAME}
Pull Request: ${env.CHANGE_ID ?: 'N/A'}
Tag: ${env.TAG_NAME ?: 'N/A'}
Docker Image: mahaklii/task-manager:latest
Result: PASSED
"""
                    )
                }

                archiveArtifacts(
                    artifacts: 'artifacts/**',
                    fingerprint: true
                )
            }
        }

        stage('10 - Cleanup') {
            steps {
                script {
                    bat(
                        returnStatus: true,
                        script: 'docker rm -f %CONTAINER_NAME% 2>NUL'
                    )
                }
            }
        }
    }

    post {
        always {
            script {
                bat(
                    returnStatus: true,
                    script: 'docker rm -f %CONTAINER_NAME% 2>NUL'
                )

                archiveArtifacts(
                    artifacts: 'artifacts/**',
                    allowEmptyArchive: true,
                    fingerprint: true
                )
            }
        }

        success {
            echo 'CI/CD PIPELINE: PASSED'
        }

        failure {
            echo 'CI/CD PIPELINE: FAILED'
        }
    }
}
