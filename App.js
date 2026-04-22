import { useState } from "react";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [candidates, setCandidates] = useState([]);

  // LOGIN
  const login = async () => {
    const res = await fetch("http://localhost:5000/login", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (data.token) {
      localStorage.setItem("token", data.token);
      setPage("dashboard");
      loadCandidates();
    } else {
      alert("Login failed");
    }
  };

  // LOAD CANDIDATES
  const loadCandidates = () => {
    fetch("http://localhost:5000/candidates")
      .then(res => res.json())
      .then(setCandidates);
  };

  // VOTE
  const vote = async (id) => {
    const token = localStorage.getItem("token");

    const res = await fetch("http://localhost:5000/vote", {
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        Authorization: token
      },
      body: JSON.stringify({candidateId:id})
    });

    alert(await res.text());
  };

  return (
    <div className="main">
      <div className="box">

        {page === "login" && (
          <>
            <h1>Login</h1>
            <input placeholder="Email" onChange={e=>setEmail(e.target.value)} />
            <input placeholder="Password" onChange={e=>setPassword(e.target.value)} />
            <button onClick={login}>Login</button>
          </>
        )}

        {page === "dashboard" && (
          <>
            <h1>Vote</h1>

            {candidates.map(c => (
              <button key={c.id} onClick={()=>vote(c.id)}>
                {c.name}
              </button>
            ))}
          </>
        )}

      </div>
    </div>
  );
}

export default App;