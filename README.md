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
