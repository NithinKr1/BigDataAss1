# Simple Image Manager

This repository contains a microservice-based application that lets users upload images and browse all uploaded files. The stack features:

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

## Build and Publish Images

Authenticate with Docker Hub, then build and push both service images. Replace `nithin` with your Docker Hub username if different.

```bash
cd ~/Desktop/BigDataAss1

docker build -t docker.io/nithin/image-api:1.0.0 ./image-api
docker push docker.io/nithin/image-api:1.0.0

docker build -t docker.io/nithin/image-web-ui:1.0.0 ./web-ui
docker push docker.io/nithin/image-web-ui:1.0.0
```

The Kubernetes manifests reference the same tags:

- `k8s/06-image-api-deployment.yaml`
- `k8s/08-web-ui-deployment.yaml`

If you publish new versions, update the manifests with the new tags.

The MongoDB deployment (`k8s/03-mongo-deployment.yaml`) uses `docker.io/library/mongo:7.0`, which is available publicly on Docker Hub.

### Optional: Offline Minikube Workflow

If your cluster cannot reach Docker Hub, you can still build locally and sideload images. After building the images, run:

```bash
minikube image load docker.io/nithin/image-api:1.0.0
minikube image load docker.io/nithin/image-web-ui:1.0.0
minikube image load docker.io/library/mongo:7.0
```

Then deploy as usual (the manifests use `imagePullPolicy: IfNotPresent`, so Kubernetes falls back to the local cache when the registry is unreachable).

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
