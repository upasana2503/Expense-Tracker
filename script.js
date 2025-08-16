class ExpenseTracker {
  constructor() {
    this.transactions = JSON.parse(localStorage.getItem("transactions")) || [];
    this.lineChart = null;
    this.pieChart = null;

    this.initializeEventListeners();
    this.updateDisplay();
    this.initializeCharts();
  }

  initializeEventListeners() {
    const form = document.getElementById("expense-form");
    const clearHistoryBtn = document.getElementById("clear-history");

    form.addEventListener("submit", (e) => this.handleFormSubmit(e));
    clearHistoryBtn.addEventListener("click", () => this.clearHistory());
  }

  handleFormSubmit(e) {
    e.preventDefault();

    const description = document.getElementById("description").value;
    const amount = parseFloat(document.getElementById("amount").value);
    const category = document.getElementById("category").value;
    const type = document.getElementById("type").value;

    const transaction = {
      id: Date.now(),
      description,
      amount,
      category,
      type,
      date: new Date().toLocaleDateString("en-IN"),
    };

    this.addTransaction(transaction);
    this.resetForm();
  }

  addTransaction(transaction) {
    this.transactions.unshift(transaction);
    this.saveToLocalStorage();
    this.updateDisplay();
    this.updateCharts();
    this.animateNewTransaction();
  }

  animateNewTransaction() {
    const firstTransaction = document.querySelector(".transaction-item");
    if (firstTransaction) {
      firstTransaction.style.animation = "none";
      firstTransaction.offsetHeight; // Trigger reflow
      firstTransaction.style.animation = "slideInRight 0.5s ease-out";
    }
  }

  resetForm() {
    document.getElementById("expense-form").reset();
  }

  updateDisplay() {
    this.updateSummaryCards();
    this.updateTransactionList();
  }

  updateSummaryCards() {
    const totalIncome = this.transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = this.transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpenses;

    document.getElementById(
      "total-income"
    ).textContent = `₹${totalIncome.toFixed(2)}`;
    document.getElementById(
      "total-expenses"
    ).textContent = `₹${totalExpenses.toFixed(2)}`;
    document.getElementById("balance").textContent = `₹${balance.toFixed(2)}`;

    // Update balance card color based on positive/negative
    const balanceCard = document.querySelector(".balance-card");
    const balanceAmount = document.getElementById("balance");

    if (balance >= 0) {
      balanceAmount.style.color = "#4CAF50";
    } else {
      balanceAmount.style.color = "#f44336";
    }
  }

  updateTransactionList() {
    const transactionList = document.getElementById("transaction-list");

    if (this.transactions.length === 0) {
      transactionList.innerHTML = `
                <div class="no-transactions">
                    <i class="fas fa-receipt"></i>
                    <p>No transactions yet. Add your first transaction above!</p>
                </div>
            `;
      return;
    }

    transactionList.innerHTML = this.transactions
      .map((transaction) => {
        const categoryIcons = {
          food: "🍔",
          transport: "🚗",
          entertainment: "🎬",
          shopping: "🛍️",
          bills: "💡",
          health: "🏥",
          income: "💰",
          other: "📦",
        };

        const iconBg =
          transaction.type === "income"
            ? "background: linear-gradient(135deg, #4CAF50, #45a049)"
            : "background: linear-gradient(135deg, #f44336, #d32f2f)";

        return `
                <div class="transaction-item">
                    <div class="transaction-info">
                        <div class="transaction-icon" style="${iconBg}">
                            ${categoryIcons[transaction.category] || "📦"}
                        </div>
                        <div class="transaction-details">
                            <h4>${transaction.description}</h4>
                            <p>${
                              transaction.category.charAt(0).toUpperCase() +
                              transaction.category.slice(1)
                            } • ${transaction.date}</p>
                        </div>
                    </div>
                    <div class="transaction-amount ${transaction.type}">
                        ${
                          transaction.type === "income" ? "+" : "-"
                        }₹${transaction.amount.toFixed(2)}
                    </div>
                </div>
            `;
      })
      .join("");
  }

  initializeCharts() {
    this.createLineChart();
    this.createPieChart();
  }

  createLineChart() {
    const ctx = document.getElementById("lineChart").getContext("2d");

    // Get last 7 days data
    const last7Days = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      last7Days.push(date.toLocaleDateString("en-IN"));
    }

    const dailyExpenses = last7Days.map((date) => {
      return this.transactions
        .filter((t) => t.type === "expense" && t.date === date)
        .reduce((sum, t) => sum + t.amount, 0);
    });

    const dailyIncome = last7Days.map((date) => {
      return this.transactions
        .filter((t) => t.type === "income" && t.date === date)
        .reduce((sum, t) => sum + t.amount, 0);
    });

    this.lineChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: last7Days.map((date) => {
          const d = new Date(date.split("/").reverse().join("-"));
          return d.toLocaleDateString("en-US", { weekday: "short" });
        }),
        datasets: [
          {
            label: "Expenses",
            data: dailyExpenses,
            borderColor: "#f44336",
            backgroundColor: "rgba(244, 67, 54, 0.1)",
            tension: 0.4,
            fill: true,
          },
          {
            label: "Income",
            data: dailyIncome,
            borderColor: "#4CAF50",
            backgroundColor: "rgba(76, 175, 80, 0.1)",
            tension: 0.4,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function (value) {
                return "₹" + value;
              },
            },
          },
        },
      },
    });
  }

  createPieChart() {
    const ctx = document.getElementById("pieChart").getContext("2d");

    const expensesByCategory = {};
    this.transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        expensesByCategory[t.category] =
          (expensesByCategory[t.category] || 0) + t.amount;
      });

    const categories = Object.keys(expensesByCategory);
    const amounts = Object.values(expensesByCategory);

    const colors = [
      "#FF6384",
      "#36A2EB",
      "#FFCE56",
      "#4BC0C0",
      "#9966FF",
      "#FF9F40",
      "#FF6384",
      "#C9CBCF",
    ];

    this.pieChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: categories.map(
          (cat) => cat.charAt(0).toUpperCase() + cat.slice(1)
        ),
        datasets: [
          {
            data: amounts,
            backgroundColor: colors.slice(0, categories.length),
            borderWidth: 2,
            borderColor: "#fff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((context.parsed / total) * 100).toFixed(1);
                return `${context.label}: ₹${context.parsed.toFixed(
                  2
                )} (${percentage}%)`;
              },
            },
          },
        },
      },
    });
  }

  updateCharts() {
    if (this.lineChart) {
      this.lineChart.destroy();
    }
    if (this.pieChart) {
      this.pieChart.destroy();
    }
    this.createLineChart();
    this.createPieChart();
  }

  clearHistory() {
    if (
      confirm(
        "Are you sure you want to clear all transaction history? This action cannot be undone."
      )
    ) {
      this.transactions = [];
      this.saveToLocalStorage();
      this.updateDisplay();
      this.updateCharts();

      // Show success animation
      const historySection = document.querySelector(".history-section");
      historySection.style.animation = "none";
      historySection.offsetHeight; // Trigger reflow
      historySection.style.animation = "fadeInUp 0.5s ease-out";
    }
  }

  saveToLocalStorage() {
    localStorage.setItem("transactions", JSON.stringify(this.transactions));
  }
}

// Initialize the expense tracker when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new ExpenseTracker();
});

// Add smooth scrolling for better UX
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault();
    document.querySelector(this.getAttribute("href")).scrollIntoView({
      behavior: "smooth",
    });
  });
});

// Add loading animation
window.addEventListener("load", () => {
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.5s ease-in-out";
  setTimeout(() => {
    document.body.style.opacity = "1";
  }, 100);
});
