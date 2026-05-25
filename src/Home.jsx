import { useEffect, useState } from "react";
import axios from "axios";
import "./Home.css";

function Home() {

  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    axios
      .get("http://localhost:8080/api/movies/trending")
      .then((response) => {

        console.log("MOVIE DATA:", response.data);

        setMovies(response.data.results || []);
        setLoading(false);

      })
      .catch((error) => {

        console.log("ERROR:", error);
        setLoading(false);

      });

  }, []);

  if (loading) {
    return <h1 className="loading">Loading Movies...</h1>;
  }

  return (
    <div className="home">

      <h1 className="title">
        STREAM AI 🎬
      </h1>

      <div className="movie-grid">

        {movies.map((movie) => (

          <div className="movie-card" key={movie.id}>

            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={movie.title}
            />

            <h2>{movie.title}</h2>

            <p>⭐ {movie.vote_average}</p>

          </div>

        ))}

      </div>

    </div>
  );
}

export default Home;