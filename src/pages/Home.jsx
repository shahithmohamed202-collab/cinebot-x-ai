import { useEffect, useState, useRef } from "react";
import axios from "axios";
import "./Home.css";

import { motion } from "framer-motion";

import {
  FaHeart,
  FaMicrophone,
  FaHome,
  FaFilm,
  FaFire,
  FaRobot,
  FaPlay,
  FaMoon,
  FaSun,
  FaTimes
} from "react-icons/fa";

function Home() {

  const API = "http://localhost:8080/api/movies";

  const [movies, setMovies] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [popular, setPopular] = useState([]);
  const [nowPlaying, setNowPlaying] = useState([]);

  const [loading, setLoading] = useState(true);

  const [selectedMovie, setSelectedMovie] = useState(null);

  const [trailerKey, setTrailerKey] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [heroIndex, setHeroIndex] = useState(0);

  const [watchlist, setWatchlist] = useState([]);

  const [genre, setGenre] = useState("All");

  const [isListening, setIsListening] = useState(false);

  const [darkMode, setDarkMode] = useState(true);

  const recognitionRef = useRef(null);

  // LOAD MOVIES

  useEffect(() => {

    const fetchMovies = async () => {

      try {

        setLoading(true);

        const [
          trending1,
          trending2,
          topRatedRes,
          upcomingRes,
          popularRes,
          nowPlayingRes
        ] = await Promise.all([

          axios.get(`${API}/trending?page=1`),
          axios.get(`${API}/trending?page=2`),

          axios.get(`${API}/top-rated`),
          axios.get(`${API}/upcoming`),
          axios.get(`${API}/popular`),
          axios.get(`${API}/now-playing`)

        ]);

        const allTrending = [
          ...trending1.data.results,
          ...trending2.data.results
        ];

        const uniqueMovies = Array.from(
          new Map(
            allTrending.map(movie => [movie.id, movie])
          ).values()
        );

        setMovies(uniqueMovies);

        setTopRated(topRatedRes.data.results || []);
        setUpcoming(upcomingRes.data.results || []);
        setPopular(popularRes.data.results || []);
        setNowPlaying(nowPlayingRes.data.results || []);

      } catch (error) {

        console.log("MOVIE FETCH ERROR:", error);

      } finally {

        setLoading(false);

      }

    };

    fetchMovies();

  }, []);

  // HERO AUTO SLIDE

  useEffect(() => {

    if (movies.length === 0) return;

    const interval = setInterval(() => {

      setHeroIndex(prev =>
        prev === movies.length - 1 ? 0 : prev + 1
      );

    }, 5000);

    return () => clearInterval(interval);

  }, [movies]);

  // LOAD WATCHLIST

  useEffect(() => {

    try {

      const savedWatchlist =
        JSON.parse(localStorage.getItem("watchlist")) || [];

      setWatchlist(savedWatchlist);

    } catch (error) {

      console.log("WATCHLIST LOAD ERROR:", error);

      setWatchlist([]);

    }

  }, []);

  // DARK MODE

  useEffect(() => {

    if (darkMode) {

      document.body.classList.remove("light-mode");

    } else {

      document.body.classList.add("light-mode");

    }

  }, [darkMode]);

  // HERO MOVIE

  const heroMovie = movies[heroIndex];

  // VOICE SEARCH

  const startVoiceSearch = () => {

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {

      alert(
        "Voice Search only works in Chrome browser"
      );

      return;

    }

    if (isListening && recognitionRef.current) {

      recognitionRef.current.stop();

      setIsListening(false);

      return;

    }

    const recognition = new SpeechRecognition();

    recognitionRef.current = recognition;

    recognition.lang = "en-US";

    recognition.continuous = false;

    recognition.interimResults = false;

    recognition.maxAlternatives = 1;

    setIsListening(true);

    recognition.start();

    recognition.onresult = (event) => {

      const transcript =
        event.results[0][0].transcript;

      setSearchTerm(transcript);

    };

    recognition.onerror = (event) => {

      console.log(
        "VOICE SEARCH ERROR:",
        event.error
      );

      setIsListening(false);

    };

    recognition.onend = () => {

      setIsListening(false);

    };

  };

  // FILTER MOVIES

  const genreMovies = movies.filter((movie) => {

    if (genre === "All") return true;

    const genres = {
      Action: 28,
      Comedy: 35,
      Horror: 27,
      Romance: 10749,
      SciFi: 878
    };

    return movie.genre_ids?.includes(
      genres[genre]
    );

  });

  const filteredMovies = genreMovies.filter((movie) =>
    movie.title
      ?.toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  // AI RECOMMENDATIONS

  const aiRecommendations = [...movies]
    .filter(movie => movie.vote_average > 7)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, 12);

  // WATCHLIST FIXED

  const toggleWatchlist = (movie) => {

    let updatedWatchlist = [];

    const exists = watchlist.some(
      item => item.id === movie.id
    );

    if (exists) {

      updatedWatchlist = watchlist.filter(
        item => item.id !== movie.id
      );

    } else {

      updatedWatchlist = [
        ...watchlist,
        movie
      ];

    }

    setWatchlist(updatedWatchlist);

    localStorage.setItem(
      "watchlist",
      JSON.stringify(updatedWatchlist)
    );

  };

  // FETCH TRAILER FIXED

  const fetchTrailer = async (movieId) => {

    try {

      setTrailerKey("loading");

      const response = await axios.get(
        `${API}/${movieId}/trailer`
      );

      const videos = response.data.results || [];

      console.log("VIDEOS:", videos);

      const trailer =
        videos.find(
          video =>
            video.site === "YouTube" &&
            video.type === "Trailer" &&
            video.official === true
        ) ||

        videos.find(
          video =>
            video.site === "YouTube" &&
            video.type === "Trailer"
        ) ||

        videos.find(
          video =>
            video.site === "YouTube" &&
            video.type === "Teaser"
        ) ||

        videos.find(
          video =>
            video.site === "YouTube"
        );

      if (trailer && trailer.key) {

        setTrailerKey(trailer.key);

      } else {

        setTrailerKey("notfound");

      }

    } catch (error) {

      console.log("TRAILER ERROR:", error);

      setTrailerKey("notfound");

    }

  };

  // FULL MOVIE LINK

  const watchFullMovie = (movieTitle) => {

    const query = encodeURIComponent(
      `${movieTitle} full movie`
    );

    window.open(
      `https://www.youtube.com/results?search_query=${query}`,
      "_blank"
    );

  };

  // CLOSE MODAL

  const closeModal = () => {

    setSelectedMovie(null);

    setTrailerKey("");

  };

  // LOADING

  if (loading) {

    return (

      <div className="skeleton-wrapper">

        {[...Array(12)].map((_, index) => (

          <div
            className="skeleton-card"
            key={index}
          ></div>

        ))}

      </div>

    );

  }

  // MOVIE ROW

  const renderMovies = (movieArray) => (

    <div className="movie-row">

      {movieArray.map((movie) => (

        <motion.div
          whileHover={{
            scale: 1.05
          }}
          className="movie-card"
          key={movie.id}
        >

          <div className="card-inner">

            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={movie.title}
              onClick={() => {

                setSelectedMovie(movie);

                fetchTrailer(movie.id);

              }}
            />

            <div className="card-overlay">

              <button
                className="play-overlay-btn"
                onClick={() => {

                  setSelectedMovie(movie);

                  fetchTrailer(movie.id);

                }}
              >

                <FaPlay />

              </button>

            </div>

            <div className="movie-info">

              <h3>{movie.title}</h3>

              <div className="movie-bottom">

                <p>⭐ {movie.vote_average}</p>

                <button
                  className={
                    watchlist.some(
                      item => item.id === movie.id
                    )
                      ? "watchlist-btn active-watchlist"
                      : "watchlist-btn"
                  }
                  onClick={(e) => {

                    e.stopPropagation();

                    toggleWatchlist(movie);

                  }}
                >

                  <FaHeart />

                </button>

              </div>

            </div>

          </div>

        </motion.div>

      ))}

    </div>

  );

  return (

    <div className="home">

      {/* SIDEBAR */}

      <div className="sidebar">

        <button
          className="side-btn"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: "smooth"
            })
          }
        >
          <FaHome />
        </button>

        <button
          className="side-btn"
          onClick={() =>
            document
              .getElementById("trending-section")
              ?.scrollIntoView({
                behavior: "smooth"
              })
          }
        >
          <FaFilm />
        </button>

        <button
          className="side-btn"
          onClick={() =>
            document
              .getElementById("ai-section")
              ?.scrollIntoView({
                behavior: "smooth"
              })
          }
        >
          <FaFire />
        </button>

        <button
          className="side-btn"
          onClick={() =>
            document
              .getElementById("watchlist-section")
              ?.scrollIntoView({
                behavior: "smooth"
              })
          }
        >
          <FaRobot />
        </button>

      </div>

      {/* NAVBAR */}

      <nav className="navbar">

        <h1 className="logo">
          CINEBOT X
        </h1>

        <div className="nav-right">

          <input
            type="text"
            placeholder="Search movies..."
            value={searchTerm}
            onChange={(e) =>
              setSearchTerm(e.target.value)
            }
            className="search-bar"
          />

          <button
            className={
              isListening
                ? "voice-btn listening"
                : "voice-btn"
            }
            onClick={startVoiceSearch}
          >

            <FaMicrophone />

          </button>

          <button
            className="theme-btn"
            onClick={() =>
              setDarkMode(!darkMode)
            }
          >

            {darkMode ? <FaSun /> : <FaMoon />}

          </button>

        </div>

      </nav>

      {/* GENRES */}

      <div className="genre-wrapper">

        {[
          "All",
          "Action",
          "Comedy",
          "Horror",
          "Romance",
          "SciFi"
        ].map((item) => (

          <button
            key={item}
            onClick={() => setGenre(item)}
            className={
              genre === item
                ? "active-genre"
                : "genre-btn"
            }
          >

            {item}

          </button>

        ))}

      </div>

      {/* HERO */}

      {heroMovie && (

        <div
          className="hero-banner"
          style={{
            backgroundImage:
              `url(https://image.tmdb.org/t/p/original${heroMovie.backdrop_path})`
          }}
        >

          <div className="overlay">

            <h1>{heroMovie.title}</h1>

            <p>{heroMovie.overview}</p>

            <button
              className="watch-btn"
              onClick={() => {

                setSelectedMovie(heroMovie);

                fetchTrailer(heroMovie.id);

              }}
            >

              <FaPlay /> Watch Trailer

            </button>

            <button
              className="watch-btn"
              style={{
                background: "#222"
              }}
              onClick={() =>
                watchFullMovie(heroMovie.title)
              }
            >

              🎬 Watch Full Movie

            </button>

          </div>

        </div>

      )}

      {/* AI */}

      <h2
        className="section-title"
        id="ai-section"
      >
        🤖 AI Recommendations
      </h2>

      {renderMovies(aiRecommendations)}

      {/* TRENDING */}

      <h2
        className="section-title"
        id="trending-section"
      >
        🔥 Trending Movies
      </h2>

      {renderMovies(filteredMovies)}

      {/* TOP RATED */}

      <h2 className="section-title">
        ⭐ Top Rated
      </h2>

      {renderMovies(topRated)}

      {/* UPCOMING */}

      <h2 className="section-title">
        🚀 Upcoming
      </h2>

      {renderMovies(upcoming)}

      {/* POPULAR */}

      <h2 className="section-title">
        🎬 Popular
      </h2>

      {renderMovies(popular)}

      {/* NOW PLAYING */}

      <h2 className="section-title">
        🍿 Now Playing
      </h2>

      {renderMovies(nowPlaying)}

      {/* WATCHLIST */}

      <h2
        className="section-title"
        id="watchlist-section"
      >
        ❤️ Your Watchlist
      </h2>

      {watchlist.length === 0 ? (

        <p className="empty-watchlist">
          No movies in watchlist yet 😢
        </p>

      ) : (

        renderMovies(watchlist)

      )}

      {/* MODAL */}

      {selectedMovie && (

        <div
          className="movie-modal"
          onClick={closeModal}
        >

          <div
            className="modal-content"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <button
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                zIndex: "999",
                width: "45px",
                height: "45px",
                borderRadius: "50%",
                border: "none",
                background: "red",
                color: "white",
                cursor: "pointer",
                fontSize: "18px"
              }}
              onClick={closeModal}
            >

              <FaTimes />

            </button>

            {trailerKey === "loading" ? (

              <div className="loading-trailer">

                <h1>Loading Trailer...</h1>

              </div>

            ) : trailerKey === "notfound" ? (

              <div className="fallback-container">

                <img
                  src={`https://image.tmdb.org/t/p/original${selectedMovie.backdrop_path}`}
                  alt={selectedMovie.title}
                />

                <div className="fallback-info">

                  <h2>
                    Trailer Not Available 😢
                  </h2>

                  <button
                    className="watch-btn"
                    onClick={() =>
                      watchFullMovie(selectedMovie.title)
                    }
                  >

                    🎬 Watch Full Movie

                  </button>

                </div>

              </div>

            ) : (

              <iframe
                width="100%"
                height="500"
                src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0`}
                title="Trailer"
                allow="autoplay; encrypted-media"
                allowFullScreen
              ></iframe>

            )}

            <div className="modal-info">

              <h1>{selectedMovie.title}</h1>

              <p>{selectedMovie.overview}</p>

              <p>
                ⭐ {selectedMovie.vote_average}
              </p>

              <p>
                📅 {selectedMovie.release_date}
              </p>

              <button
                className="watch-btn"
                onClick={() =>
                  watchFullMovie(selectedMovie.title)
                }
              >

                🎬 Watch Full Movie

              </button>

            </div>

          </div>

        </div>

      )}

      {/* MOBILE NAV */}

      <div className="mobile-nav">

        <button
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: "smooth"
            })
          }
        >
          <FaHome />
        </button>

        <button
          onClick={() =>
            document
              .getElementById("trending-section")
              ?.scrollIntoView({
                behavior: "smooth"
              })
          }
        >
          <FaFilm />
        </button>

        <button
          onClick={() =>
            document
              .getElementById("ai-section")
              ?.scrollIntoView({
                behavior: "smooth"
              })
          }
        >
          <FaFire />
        </button>

        <button
          onClick={() =>
            document
              .getElementById("watchlist-section")
              ?.scrollIntoView({
                behavior: "smooth"
              })
          }
        >
          <FaHeart />
        </button>

      </div>

    </div>

  );

}

export default Home;