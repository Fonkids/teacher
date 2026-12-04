// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAbfEjJ3UjuZVO27YLYlBRZv3wiFf9o4GQ",
  authDomain: "fonkids-8088b.firebaseapp.com",
  databaseURL: "https://fonkids-8088b-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "fonkids-8088b",
  storageBucket: "fonkids-8088b.firebasestorage.app",
  messagingSenderId: "13218132719",
  appId: "1:13218132719:web:c0e41ae44582904508211a",
  measurementId: "G-02LERX4B7R"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

console.log("Firebase initialized");
console.log(firebase.apps);