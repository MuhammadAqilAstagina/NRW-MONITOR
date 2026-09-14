const mqtt = require('mqtt');
const { telemetry: telemetryService } = require('../services');
const { node: nodeRepository } = require('../repositories');

let client = null;
let ioInstance = null;

function connectMqtt(io) {
  ioInstance = io;
  const brokerUrl = process.env.MQTT_URL || 'mqtt://localhost:1883';

  console.log(`📡 MQTT connecting to ${brokerUrl}...`);

  client = mqtt.connect(brokerUrl, {
    clientId: `nrw-server-${Math.random().toString(16).slice(2, 8)}`,
    clean: true,
    reconnectPeriod: 5000,
    connectTimeout: 10000,
  });

  client.on('connect', () => {
    console.log('✅ MQTT connected');
    client.subscribe('nrw/telemetry/+', { qos: 0 }, (err) => {
      if (err) {
        console.error('❌ MQTT subscribe error:', err.message);
      } else {
        console.log('📡 MQTT subscribed to nrw/telemetry/+');
      }
    });
  });

  client.on('message', async (topic, payload) => {
    try {
      const parts = topic.split('/');
      if (parts.length !== 3 || parts[0] !== 'nrw' || parts[1] !== 'telemetry') return;

      const nodeIdCode = parts[2];
      const data = JSON.parse(payload.toString());

      const result = await telemetryService.ingestTelemetry({
        nodeIdCode,
        flowRate: data.flowRate,
        pressure: data.pressure,
        pumpStatus: data.pumpStatus,
        temperature: data.temperature,
        batteryLevel: data.batteryLevel,
        signalStrength: data.signalStrength,
        quality: data.quality || 'GOOD',
        valvePosition: data.valvePosition,
        source: 'MQTT',
        rawPayload: data,
      });

      if (ioInstance && result.nodeUpdated && result.log) {
        const node = await nodeRepository.findByNodeId(nodeIdCode);
        if (node?.zoneId) {
          ioInstance.to(`zone:${node.zoneId}`).emit('telemetry:update', {
            nodeId: node.id,
            nodeIdCode: node.nodeId,
            flowRate: result.log.flowRate,
            pressure: result.log.pressure,
            pumpStatus: result.log.pumpStatus,
            recordedAt: result.log.recordedAt,
            alerts: result.alerts || [],
          });
        }
      }

      console.log(`📨 MQTT ingest: ${nodeIdCode} → flow=${data.flowRate} pressure=${data.pressure}`);
    } catch (err) {
      console.error('❌ MQTT message error:', err.message);
    }
  });

  client.on('error', (err) => {
    console.error('❌ MQTT error:', err.message);
  });

  client.on('offline', () => {
    console.warn('⚠️ MQTT offline, reconnecting...');
  });

  client.on('reconnect', () => {
    console.log('📡 MQTT reconnecting...');
  });
}

function disconnectMqtt() {
  if (client) {
    console.log('📡 MQTT disconnecting...');
    client.end(true);
    client = null;
  }
}

module.exports = { connectMqtt, disconnectMqtt };
