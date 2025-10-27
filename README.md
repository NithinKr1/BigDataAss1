# Simple Image Manager

This repository contains a microservice-based application that lets users upload images, browse all uploaded files, and view a random dog photo from a public API. The stack features:

- `web-ui`: Node.js + Express + EJS front-end that proxies uploads to the API and renders the gallery.
- `image-api`: Python + Flask backend storing metadata in MongoDB and image binaries on a persistent volume.
- `metadata-db`: MongoDB instance configured with persistent storage.

All components are deployable to Kubernetes with manifests stored under `k8s/`.

## Project Structure

- `web-ui/` — Node.js UI service (Express, EJS) plus Dockerfile.
- `image-api/` — Flask API service with MongoDB integration and Dockerfile.
- `k8s/` — Kubernetes manifests (Secrets, PVCs, Deployments, Services).
- `docs/` — Assignment report and video walkthrough script.

## Prerequisites

- Docker
- kubectl configured for your Kubernetes cluster (Minikube supported)
- Optional: A Kubernetes storage class that provisions `ReadWriteOnce` PersistentVolumeClaims.

## Minikube (No Docker Hub) Quickstart

Recommended: build images on the host, then import them into Minikube. This avoids proxy and registry access issues.

1) Build on the host

```bash
cd ~/Desktop/BigDataAss1
docker build -t nithin/image-api:latest ./image-api
docker build -t nithin/image-web-ui:latest ./web-ui
```

2) Load into Minikube

```bash
minikube image load nithin/image-api:latest
minikube image load nithin/image-web-ui:latest
```

3) Ensure Kubernetes uses local images

The deployments are configured with `imagePullPolicy: Never` so they won’t pull from a registry. If you change tags, update:

- `k8s/06-image-api-deployment.yaml`
- `k8s/08-web-ui-deployment.yaml`

4) Apply manifests

```bash
kubectl apply -f k8s/
kubectl get pods,svc,pvc
```

5) Open the UI

```bash
minikube service web-ui-service
```

### Alternative: Build inside Minikube’s Docker

```bash
eval "$(minikube docker-env)"
docker build -t nithin/image-api:latest ./image-api
docker build -t nithin/image-web-ui:latest ./web-ui
```

Return to host Docker when done:

```bash
eval "$(minikube docker-env -u)"
```

### Troubleshooting

- Image pulls blocked (ImagePullBackOff): preload base images into Minikube

```bash
minikube image load --overwrite mongo:latest
kubectl rollout restart deployment/mongo
```

- Minikube Docker proxy issues: check and clear proxy inside the VM

```bash
minikube ssh "sudo systemctl show docker --property=Environment"
minikube ssh "sudo rm -f /etc/systemd/system/docker.service.d/http-proxy.conf && sudo systemctl daemon-reload && sudo systemctl restart docker"
```

## Deploy Everything to Kubernetes

Assuming the current working directory contains this repository:

```bash
kubectl apply -f k8s/
```

This command creates the Secret, PVCs, Deployments, and Services in the order defined by the manifest filenames.

## Find the NodePort and Access the Application

```bash
kubectl get service web-ui-service
```

Note the `NODE-PORT` value (default defined in the manifest is `32080`). In your browser, navigate to:

```
http://<NODE_IP>:<NODE_PORT>/
```

Where `<NODE_IP>` is any accessible worker node IP address in your cluster.

## Teardown

```bash
kubectl delete -f k8s/
```
