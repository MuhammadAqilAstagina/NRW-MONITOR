import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "NRW Monitor API",
      version: "1.0.0",
      description: "API documentation for NRW Monitor - Water Network Management System",
      contact: {
        name: "NRW Monitor Team",
        email: "dev@nrw-monitor.local",
      },
    },
    servers: [
      {
        url: "http://localhost:3001/api",
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
        apiKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "X-API-Key",
        },
      },
      schemas: {
        Node: {
          type: "object",
          properties: {
            id: { type: "integer" },
            nodeId: { type: "string" },
            name: { type: "string" },
            typeId: { type: "integer" },
            meterTypeId: { type: "integer", nullable: true },
            meterTypeValue: { type: "number", nullable: true },
            zoneId: { type: "integer", nullable: true },
            location: { type: "string", nullable: true },
            description: { type: "string", nullable: true },
            sr: { type: "number", nullable: true },
            scadaCode: { type: "string", nullable: true, description: "Station id as a single integer (digits only)" },
            isActive: { type: "boolean" },
            status: { type: "string", enum: ["ONLINE", "OFFLINE", "ERROR"] },
            isLocked: { type: "boolean" },
            lastDataAt: { type: "string", format: "date-time", nullable: true },
            posX: { type: "number", nullable: true },
            posY: { type: "number", nullable: true },
            lps: { type: "number" },
            currentPressure: { type: "number" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            deletedAt: { type: "string", format: "date-time", nullable: true },
            sensors: {
              type: "array",
              items: { $ref: "#/components/schemas/NodeSensor" },
            },
          },
        },
        NodeSensor: {
          type: "object",
          properties: {
            id: { type: "integer" },
            nodeId: { type: "integer" },
            niId: { type: "integer" },
            instrument: { type: "string" },
            value: { type: "number" },
            unit: { type: "string", nullable: true },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        Zone: {
          type: "object",
          properties: {
            id: { type: "integer" },
            code: { type: "string" },
            name: { type: "string" },
            description: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            deletedAt: { type: "string", format: "date-time", nullable: true },
          },
        },
        Edge: {
          type: "object",
          properties: {
            id: { type: "integer" },
            fromNodeId: { type: "integer" },
            toNodeId: { type: "integer" },
            label: { type: "string", nullable: true },
            capacity: { type: "number", nullable: true },
            direction: { type: "string", enum: ["one_way", "two_way"] },
            diameter: { type: "number", nullable: true },
            material: { type: "string", nullable: true },
            length: { type: "number", nullable: true },
            roughness: { type: "number", nullable: true },
            isActive: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            deletedAt: { type: "string", format: "date-time", nullable: true },
          },
        },
        Reading: {
          type: "object",
          properties: {
            id: { type: "integer" },
            nodeId: { type: "integer" },
            periodStart: { type: "string", format: "date" },
            periodEnd: { type: "string", format: "date" },
            produksi: { type: "number" },
            distribusi: { type: "number" },
            billed: { type: "number" },
            debitAir: { type: "number", nullable: true },
            pemakaian: { type: "number", nullable: true },
            nrw: { type: "number", nullable: true },
            source: { type: "string" },
            operatorId: { type: "string", nullable: true },
            operatorName: { type: "string", nullable: true },
            notes: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        NrwCalculation: {
          type: "object",
          properties: {
            id: { type: "integer" },
            zoneId: { type: "integer" },
            periodStart: { type: "string", format: "date" },
            periodEnd: { type: "string", format: "date" },
            totalProduksi: { type: "number" },
            totalDistribusi: { type: "number" },
            totalBilled: { type: "number" },
            totalPemakaian: { type: "number" },
            totalNRW: { type: "number" },
            totalNRWPercent: { type: "number" },
            physicalLoss: { type: "number", nullable: true },
            commercialLoss: { type: "number", nullable: true },
            totalSR: { type: "number", nullable: true },
            pemakaianPerSR: { type: "number", nullable: true },
            rasioVsTarget: { type: "number", nullable: true },
            calculationMethod: { type: "string" },
            computedAt: { type: "string", format: "date-time" },
            computedBy: { type: "string" },
            notes: { type: "string", nullable: true },
          },
        },
        ThresholdAlert: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: [
                "FLOW_LOW",
                "FLOW_HIGH",
                "PRESSURE_LOW",
                "PRESSURE_HIGH",
                "PUMP_OFFLINE",
                "NRW_HIGH",
              ],
            },
            severity: { type: "string", enum: ["warning", "critical"] },
            message: { type: "string" },
            value: { type: "number" },
            threshold: { type: "number" },
          },
        },
        ZoneThresholdStatus: {
          type: "object",
          properties: {
            configured: { type: "boolean" },
            targetNRW: { type: "number", nullable: true },
            nodesWithAlerts: { type: "integer" },
            totalNodes: { type: "integer" },
            nodes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer" },
                  nodeId: { type: "string" },
                  name: { type: "string" },
                  alerts: { type: "array", items: { $ref: "#/components/schemas/ThresholdAlert" } },
                },
              },
            },
          },
        },
        AuthLogin: {
          type: "object",
          required: ["username", "password"],
          properties: {
            username: { type: "string" },
            password: { type: "string", format: "password" },
          },
        },
        AuthResponse: {
          type: "object",
          properties: {
            user: { $ref: "#/components/schemas/User" },
            forcePasswordChange: { type: "boolean" },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            error: { type: "string" },
            details: { type: "object", nullable: true },
          },
        },
        Success: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            data: { type: "object" },
            meta: { type: "object", nullable: true },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ["./src/routes/*.ts"],
};

const swaggerSpec = swaggerJsdoc(options);

export { swaggerSpec, swaggerUi };
