// Dynamically resolve backend API address from the browser window's location hostname
// In local dev, it resolves to localhost:8000. In Chernobyl, it resolves to 192.168.0.104:8000.
const API_BASE_URL = `http://${window.location.hostname}:8000/api`;

const getHeaders = () => {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  // Authentication
  async login(username, password) {
    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    const res = await fetch(`${API_BASE_URL}/auth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Falha ao autenticar.");
    }
    const data = await res.json();
    localStorage.setItem("token", data.access_token);
    return data;
  },

  async register(username, password) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Falha ao registrar usuário.");
    }
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "GET",
      headers: getHeaders(),
    });
    if (!res.ok) {
      throw new Error("Sessão inválida.");
    }
    return res.json();
  },

  logout() {
    localStorage.removeItem("token");
  },

  // Stocks
  async searchStocks(query) {
    const res = await fetch(`${API_BASE_URL}/stocks/search?q=${encodeURIComponent(query || "")}`, {
      method: "GET",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao pesquisar ativos.");
    return res.json();
  },

  async getQuote(ticker) {
    const res = await fetch(`${API_BASE_URL}/stocks/quote/${ticker}`, {
      method: "GET",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao obter cotação do ativo.");
    return res.json();
  },

  async getHistory(ticker, range = "3mo") {
    const res = await fetch(`${API_BASE_URL}/stocks/history/${ticker}?range=${range}`, {
      method: "GET",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao obter histórico do ativo.");
    return res.json();
  },

  // Watchlist
  async getWatchlist() {
    const res = await fetch(`${API_BASE_URL}/watchlist`, {
      method: "GET",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao carregar lista de monitoramento.");
    return res.json();
  },

  async addToWatchlist(ticker) {
    const res = await fetch(`${API_BASE_URL}/watchlist`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ ticker }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Erro ao adicionar ativo.");
    }
    return res.json();
  },

  async removeFromWatchlist(ticker) {
    const res = await fetch(`${API_BASE_URL}/watchlist/${ticker}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao remover ativo da lista.");
    return res.json();
  },

  // Alerts
  async getAlerts() {
    const res = await fetch(`${API_BASE_URL}/alerts`, {
      method: "GET",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao carregar alertas.");
    return res.json();
  },

  async createAlert(ticker, threshold_type, threshold_val) {
    const res = await fetch(`${API_BASE_URL}/alerts`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ ticker, threshold_type, threshold_val: parseFloat(threshold_val) }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Erro ao criar alerta.");
    }
    return res.json();
  },

  async deleteAlert(alertId) {
    const res = await fetch(`${API_BASE_URL}/alerts/${alertId}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao excluir alerta.");
    return res.json();
  },

  // Portfolio & Simulated Orders
  async getPortfolio() {
    const res = await fetch(`${API_BASE_URL}/portfolio`, {
      method: "GET",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Erro ao carregar carteira.");
    return res.json();
  },

  async executeOrder(ticker, action, quantity) {
    const res = await fetch(`${API_BASE_URL}/portfolio/order`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ ticker, action, quantity: parseInt(quantity) }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Erro ao executar ordem.");
    }
    return res.json();
  },

  async importPortfolio(file) {
    const formData = new FormData();
    formData.append("file", file);

    const token = localStorage.getItem("token");
    const headers = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}/portfolio/import`, {
      method: "POST",
      headers: headers,
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Erro ao importar planilha B3.");
    }
    return res.json();
  },

  async updateCashBalance(amount) {
    const res = await fetch(`${API_BASE_URL}/portfolio/cash`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify({ cash_balance: parseFloat(amount) }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Erro ao atualizar saldo.");
    }
    return res.json();
  },

  async clearPortfolio() {
    const res = await fetch(`${API_BASE_URL}/portfolio/clear`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Erro ao limpar carteira.");
    }
    return res.json();
  }
};
