# EC2 REST API

A simple Node.js + Express REST API ready to deploy on AWS EC2.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Welcome message & list of endpoints |
| `GET` | `/health` | Health check |
| `GET` | `/api/items` | List all items |
| `GET` | `/api/items/:id` | Get an item by ID |
| `POST` | `/api/items` | Create an item (`{"name": "...", "description": "..."}`) |
| `PUT` | `/api/items/:id` | Update an item |
| `DELETE` | `/api/items/:id` | Delete an item |

## Run Locally

```bash
npm install
npm start
```

## Deploy on Ubuntu EC2 (One Command)

After cloning this repo on your EC2 instance:

```bash
cd ec2-rest-api
chmod +x setup-ec2.sh
./setup-ec2.sh
```
