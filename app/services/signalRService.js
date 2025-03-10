// services/signalRService.js
import * as signalR from "@microsoft/signalr";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../../environment/environment.Development";

class SignalRService {
  constructor() {
    this.connection = null;
    this.listeners = {};
  }

  async getAuthToken() {
    return await AsyncStorage.getItem("token");
  }

  async startConnection() {
    try {
      const token = await this.getAuthToken();

      // Log the hub URL for debugging
      const hubUrl = `${BASE_URL}/accessLogHub`;
      console.log("Attempting to connect to SignalR hub at:", hubUrl);

      this.connection = new signalR.HubConnectionBuilder()
        .withUrl(hubUrl, {
          accessTokenFactory: () => token,
          skipNegotiation: false,
          transport: signalR.HttpTransportType.WebSockets,
        })
        .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
        .configureLogging(signalR.LogLevel.Debug) // Set to Debug for more logs
        .build();

      // Register event handlers before starting the connection
      this.connection.on("ReceiveAccessLog", (accessLog) => {
        console.log("Access log received:", accessLog);
        if (this.listeners["ReceiveAccessLog"]) {
          this.listeners["ReceiveAccessLog"].forEach((callback) =>
            callback(accessLog)
          );
        }
      });

      // Log connection state changes
      this.connection.onclose((error) => {
        console.log("SignalR connection closed:", error);
      });

      await this.connection.start();
      console.log("SignalR Connected successfully");
      return true;
    } catch (error) {
      console.error("SignalR Connection Error:", error);

      // More detailed logging to help diagnose the issue
      if (error.message && error.message.includes("404")) {
        console.error(
          "The SignalR hub endpoint could not be found. Check your API URL and hub path."
        );
      } else if (error.message && error.message.includes("CORS")) {
        console.error(
          "CORS issue detected. Make sure your backend allows connections from your app."
        );
      }

      return false;
    }
  }

  async stopConnection() {
    // Implementation here
  }

  addListener(eventName, callback) {
    if (!this.listeners[eventName]) {
      this.listeners[eventName] = [];
    }
    this.listeners[eventName].push(callback);
  }

  removeListener(eventName, callback) {
    if (this.listeners[eventName]) {
      this.listeners[eventName] = this.listeners[eventName].filter(
        (cb) => cb !== callback
      );
    }
  }

  isConnected() {
    return this.connection?.state === signalR.HubConnectionState.Connected;
  }
}

export default new SignalRService();
