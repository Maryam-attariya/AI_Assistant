import dns from "node:dns";

dns.setServers(["8.8.8.8"]);

dns.resolveSrv(
  "_mongodb._tcp.cluster0.mwjkqch.mongodb.net",
  (error, addresses) => {
    if (error) {
      console.log("DNS Error:", error);
      return;
    }

    console.log("MongoDB DNS Records:", addresses);
  }
);