import { useEffect, useState } from "react";

function App() {
  const [message, setMessage] = useState("Connecting to backend...");

  useEffect(() => {
    fetch("http://localhost:5001/api/test")
      .then((response) => response.json())
      .then((data) => {
        setMessage(data.message);
      })
      .catch((error) => {
        console.error("Error:", error);
        setMessage("Could not connect to backend");
      });
  }, []);

  return (
    <div>
      <h1>CommitSense</h1>
      <h2>{message}</h2>
    </div>
  );
}

export default App;
