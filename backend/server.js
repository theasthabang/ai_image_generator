const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { buildSchema } = require('graphql');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

// Initialize Database
const db = new sqlite3.Database('./database.sqlite');

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      originalPrompt TEXT,
      enhancedPrompt TEXT,
      imageUrl TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

// Define GraphQL schema
const schema = buildSchema(`
  type HistoryItem {
    id: ID!
    originalPrompt: String
    enhancedPrompt: String
    imageUrl: String
    timestamp: String
  }
  
  type Query {
    getHistory: [HistoryItem]
  }
  
  type Mutation {
    enhancePrompt(input: String!, count: Int!): [String]
  }
`);

const root = {
  getHistory: () => {
    return new Promise((resolve, reject) => {
      db.all("SELECT * FROM history ORDER BY timestamp DESC", [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });
  },
  
  enhancePrompt: ({ input, count }) => {
    return new Promise((resolve, reject) => {
      const baseModifiers = "highly detailed, 8k resolution, cinematic lighting, masterpiece, sharp focus, stunning composition";
      let styleModifiers = "";
      
      const lowerInput = input.toLowerCase();
      if (lowerInput.includes('anime') || lowerInput.includes('studio ghibli')) {
          styleModifiers = ", anime style inspired by Studio Ghibli, soft pastel colors, hand-drawn aesthetic, whimsical";
      } else if (lowerInput.includes('cyberpunk') || lowerInput.includes('neon')) {
          styleModifiers = ", neon lighting, cyberpunk aesthetic, rainy streets, futuristic, synthwave details";
      } else if (lowerInput.includes('realistic')) {
          styleModifiers = ", hyper-realistic, photograph, 35mm lens, photorealistic, intricate detail";
      } else {
          styleModifiers = ", beautiful dreamy atmosphere, vibrant colors";
      }
      
      const enhanced = `${input}, ${baseModifiers}${styleModifiers}`;
      
      const imageCount = Math.max(1, Math.min(count, 4));
      const imageUrls = [];
      let completed = 0;

      for (let i = 0; i < imageCount; i++) {
        const seed = Math.floor(Math.random() * 100000000);
        const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhanced)}?width=1024&height=1024&nologo=true&seed=${seed}`;
        imageUrls.push(imageUrl);
        
        db.run(`INSERT INTO history (originalPrompt, enhancedPrompt, imageUrl) VALUES (?, ?, ?)`, 
          [input, enhanced, imageUrl], 
          function(err) {
            if (err) console.error("Database Save Error:", err);
            
            completed++;
            if (completed === imageCount) {
              resolve(imageUrls);
            }
        });
      }
    });
  }
};

const app = express();
app.use(cors());

app.use('/graphql', graphqlHTTP({
  schema: schema,
  rootValue: root,
  graphiql: true,
}));

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Backend Server running on http://localhost:${PORT}/graphql`);
});
