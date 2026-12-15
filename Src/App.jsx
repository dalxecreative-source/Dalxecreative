
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Building2, Users, Package, ShoppingCart, HandCoins,
  Truck, FileText, BarChart3, Settings, LogOut, Menu, X, Search,
  Bell, RefreshCw, ShieldCheck, Wallet, CircleDollarSign, Plus,
  Building, Pencil, Trash2, Save, Minus, Printer, Eye, History
} from "lucide-react";
import { supabase } from "./lib/Supabase.js";

const nav = [
  ["Dashboard", LayoutDashboard],
  ["Companies", Building2],
  ["Customers", Users],
  ["Inventory", Package],
  ["Sales", ShoppingCart],
  ["Debts", HandCoins],
  ["Suppliers", Truck],
  ["Invoices", FileText],
  ["Reports", BarChart3],
  ["Settings", Settings]
];

const emptyProduct = {
  name: "", sku: "", description: "",
  cost_price: "", selling_price: "",
  stock_quantity: "", low_stock_alert: "5"
};

const emptyCustomer = { name: "", phone: "", address: "" };
const emptySupplier = { name: "", phone: "", address: "" };

export default function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState("");

  const [companies, setCompanies] = useState([]);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companySaving, setCompanySaving] = useState(false);
  const [companyError, setCompanyError] = useState("");
  const [companyMessage, setCompanyMessage] = useState("");
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    name: "", email: "", phone: "", password: "",
    address: "", baseCurrent: ""
  });

  const [products, setProducts] = useState([]);
  const [productLoading, setProductLoading] = useState(false);
  const [productSaving, setProductSaving] = useState(false);
  const [productError, setProductError] = useState("");
  const [productMessage, setProductMessage] = useState("");
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [productSearch, setProductSearch] = useState("");

  const [customers, setCustomers] = useState([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSaving, setCustomerSaving] = useState(false);
  const [customerError, setCustomerError] = useState("");
  const [customerMessage, setCustomerMessage] = useState("");
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [customerForm, setCustomerForm] = useState(emptyCustomer);
  const [customerSearch, setCustomerSearch] = useState("");

  const [suppliers, setSuppliers] = useState([]);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const [supplierSaving, setSupplierSaving] = useState(false);
  const [supplierError, setSupplierError] = useState("");
  const [supplierMessage, setSupplierMessage] = useState("");
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supplierForm, setSupplierForm] = useState(emptySupplier);
  const [supplierSearch, setSupplierSearch] = useState("");

  // SALES AND INVOICES
  const [sales, setSales] = useState([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesSaving, setSalesSaving] = useState(false);
  const [salesError, setSalesError] = useState("");
  const [salesMessage, setSalesMessage] = useState("");
  const [saleCustomer, setSaleCustomer] = useState("");
  const [salePayment, setSalePayment] = useState("Cash");
  const [salePaid, setSalePaid] = useState("");
  const [saleItems, setSaleItems] = useState([]);
  const [saleSearch, setSaleSearch] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // DEBTS
  const [debts, setDebts] = useState([]);
  const [debtsLoading, setDebtsLoading] = useState(false);
  const [debtsError, setDebtsError] = useState("");
  const [debtsMessage, setDebtsMessage] = useState("");
  const [debtSearch, setDebtSearch] = useState("");
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [debtPayments, setDebtPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [stats, setStats] = useState({
    companies: "—", customers: "—", products: "—", sales: "—"
  });

  const money = value => Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function invoiceStatus(sale) {
    const balance = Number(sale.balance || 0);
    const paid = Number(sale.paid_amount || 0);
    if (balance <= 0) return "Paid";
    if (paid > 0) return "Partially Paid";
    return "Unpaid";
  }

  function customerName(sale) {
    return customers.find(c => c.id === sale.customer_id)?.name ||
      "Walk-in / No Customer";
  }

  function debtCustomerName(debt) {
    return customers.find(c => c.id === debt.customer_id)?.name ||
      "Unknown Customer";
  }

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (!mounted) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setChecking(false);
    }

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, next) => {
        setSession(next);
        if (!next) {
          setProfile(null);
          setCompanies([]);
          setProducts([]);
          setCustomers([]);
          setSuppliers([]);
          setSales([]);
          setDebts([]);
          setSelectedInvoice(null);
          setSelectedDebt(null);
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.user) loadDashboard();
  }, [session]);

  useEffect(() => {
    if (page === "Companies" && profile?.role === "super_admin") loadCompanies();
    if (page === "Inventory" && profile?.role === "company_admin") loadProducts();
    if (page === "Customers" && profile?.role === "company_admin") loadCustomers();
    if (page === "Suppliers" && profile?.role === "company_admin") loadSuppliers();

    if (
      ["Sales", "Invoices", "Debts"].includes(page) &&
      profile?.role === "company_admin"
    ) {
      loadSalesPage();
    }

    if (page === "Debts" && profile?.role === "company_admin") {
      loadDebts();
    }
  }, [page, profile]);

  async function loadDashboard() {
    if (!session?.user) return;

    setProfileError("");

    const { data: p, error: profileFetchError } = await supabase
      .from("profiles")
      .select("full_name, role, company_id, username")
      .eq("id", session.user.id)
      .maybeSingle();

    if (profileFetchError) {
      setProfile(null);
      setProfileError(profileFetchError.message);
      return;
    }

    setProfile(p || null);

    const tables = ["companies", "biz_customers", "biz_products", "biz_sales"];

    const values = await Promise.all(
      tables.map(async table => {
        let query = supabase.from(table).select("*", {
          count: "exact", head: true
        });

        if (
          p?.role === "company_admin" &&
          p.company_id &&
          table.startsWith("biz_")
        ) {
          query = query.eq("company_id", p.company_id);
        }

        const { count, error: e } = await query;
        return e ? "—" : (count ?? 0).toLocaleString();
      })
    );

    setStats({
      companies: values[0],
      customers: values[1],
      products: values[2],
      sales: values[3]
    });
  }

  async function loadCompanies() {
    setCompanyLoading(true);
    setCompanyError("");

    const { data, error: e } = await supabase
      .from("companies")
      .select("id, name, email, phone, adress, base_currency")
      .order("name", { ascending: true });

    if (e) {
      setCompanyError(e.message);
      setCompanies([]);
    } else {
      setCompanies(data || []);
    }

    setCompanyLoading(false);
  }

  async function addCompany(e) {
    e.preventDefault();

    if (profile?.role !== "super_admin") {
      setCompanyError("Only Super Admin can register companies.");
      return;
    }

    if (!companyForm.name.trim() || !companyForm.email.trim() || !companyForm.password) {
      setCompanyError("Company name, Gmail and password are required.");
      return;
    }

    if (companyForm.password.length < 8) {
      setCompanyError("Password must be at least 8 characters.");
      return;
    }

    setCompanySaving(true);
    setCompanyError("");
    setCompanyMessage("");

    try {
      const { data: result, error: registerError } =
        await supabase.functions.invoke("register-company", {
          body: {
            name: companyForm.name.trim(),
            email: companyForm.email.trim().toLowerCase(),
            password: companyForm.password,
            phone: companyForm.phone.trim(),
            address: companyForm.address.trim(),
            base_currency: companyForm.baseCurrent.trim()
          }
        });

      if (registerError || result?.error || !result?.success) {
        let message = result?.details || result?.error ||
          registerError?.message || "Company registration failed.";

        if (registerError?.context) {
          try {
            const response = await registerError.context.json();
            message = response?.details || response?.error || message;
          } catch {}
        }

        setCompanyError(message);
      } else {
        setCompanyMessage("Company registered successfully.");
        setCompanyForm({
          name: "", email: "", phone: "", password: "",
          address: "", baseCurrent: ""
        });
        setShowCompanyForm(false);
        await loadCompanies();
        await loadDashboard();
      }
    } catch (err) {
      setCompanyError(err?.message || "Company registration failed.");
    } finally {
      setCompanySaving(false);
    }
  }

  // INVENTORY
  async function loadProducts() {
    if (!profile?.company_id) {
      setProductError("Company workspace was not found.");
      return;
    }

    setProductLoading(true);
    setProductError("");

    const { data, error: e } = await supabase
      .from("biz_products")
      .select("*")
      .eq("company_id", profile.company_id)
      .order("created_at", { ascending: false });

    if (e) {
      setProductError(e.message);
      setProducts([]);
    } else {
      setProducts(data || []);
    }

    setProductLoading(false);
  }

  function openNewProductForm() {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setProductError("");
    setProductMessage("");
    setShowProductForm(true);
  }

  function openEditProductForm(product) {
    setEditingProduct(product);
    setProductForm({
      name: product.name || "",
      sku: product.sku || "",
      description: product.description || "",
      cost_price: String(product.cost_price ?? ""),
      selling_price: String(product.selling_price ?? ""),
      stock_quantity: String(product.stock_quantity ?? ""),
      low_stock_alert: String(product.low_stock_alert ?? 5)
    });
    setProductError("");
    setProductMessage("");
    setShowProductForm(true);
  }

  async function saveProduct(e) {
    e.preventDefault();

    if (profile?.role !== "company_admin" || !profile?.company_id) {
      setProductError("Only a company administrator can manage products.");
      return;
    }

    if (!productForm.name.trim()) {
      setProductError("Product name is required.");
      return;
    }

    const cost = Number(productForm.cost_price);
    const selling = Number(productForm.selling_price);
    const quantity = Number(productForm.stock_quantity);
    const alertLevel = Number(productForm.low_stock_alert);

    if (
      productForm.cost_price === "" ||
      productForm.selling_price === "" ||
      productForm.stock_quantity === "" ||
      !Number.isFinite(cost) ||
      !Number.isFinite(selling) ||
      !Number.isInteger(quantity) ||
      !Number.isInteger(alertLevel) ||
      cost < 0 || selling < 0 || quantity < 0 || alertLevel < 0
    ) {
      setProductError("Check prices and quantities. They must be valid non-negative numbers.");
      return;
    }

    const productData = {
      company_id: profile.company_id,
      name: productForm.name.trim(),
      sku: productForm.sku.trim() || null,
      description: productForm.description.trim() || null,
      cost_price: cost,
      selling_price: selling,
      stock_quantity: quantity,
      low_stock_alert: alertLevel
    };

    setProductSaving(true);
    setProductError("");
    setProductMessage("");

    try {
      let result;

      if (editingProduct) {
        result = await supabase.from("biz_products")
          .update(productData)
          .eq("id", editingProduct.id)
          .eq("company_id", profile.company_id);
      } else {
        result = await supabase.from("biz_products").insert(productData);
      }

      if (result.error) throw result.error;

      setProductMessage(
        editingProduct ? "Product updated successfully." : "Product added successfully."
      );
      setShowProductForm(false);
      setEditingProduct(null);
      setProductForm(emptyProduct);
      await loadProducts();
    } catch (err) {
      setProductError(err?.message || "Could not save product.");
    } finally {
      setProductSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;

    const { error: e } = await supabase.from("biz_products")
      .delete()
      .eq("id", product.id)
      .eq("company_id", profile.company_id);

    if (e) {
      setProductError(e.message);
    } else {
      setProductMessage("Product deleted successfully.");
      await loadProducts();
    }
  }

  // CUSTOMERS
  async function loadCustomers() {
    if (!profile?.company_id) {
      setCustomerError("Company workspace was not found.");
      return;
    }

    setCustomerLoading(true);
    setCustomerError("");

    const { data, error: e } = await supabase.from("biz_customers")
      .select("*")
      .eq("company_id", profile.company_id)
      .order("created_at", { ascending: false });

    if (e) {
      setCustomerError(e.message);
      setCustomers([]);
    } else {
      setCustomers(data || []);
    }

    setCustomerLoading(false);
  }

  function openNewCustomerForm() {
    setEditingCustomer(null);
    setCustomerForm(emptyCustomer);
    setCustomerError("");
    setCustomerMessage("");
    setShowCustomerForm(true);
  }

  function editCustomer(customer) {
    setEditingCustomer(customer);
    setCustomerForm({
      name: customer.name || "",
      phone: customer.phone || "",
      address: customer.address || ""
    });
    setCustomerError("");
    setCustomerMessage("");
    setShowCustomerForm(true);
  }

  async function saveCustomer(e) {
    e.preventDefault();

    if (profile?.role !== "company_admin" || !profile?.company_id) {
      setCustomerError("Only a company administrator can manage customers.");
      return;
    }

    if (!customerForm.name.trim()) {
      setCustomerError("Customer name is required.");
      return;
    }

    const customerData = {
      company_id: profile.company_id,
      name: customerForm.name.trim(),
      phone: customerForm.phone.trim() || null,
      address: customerForm.address.trim() || null
    };

    setCustomerSaving(true);
    setCustomerError("");
    setCustomerMessage("");

    try {
      let result;

      if (editingCustomer) {
        result = await supabase.from("biz_customers")
          .update(customerData)
          .eq("id", editingCustomer.id)
          .eq("company_id", profile.company_id);
      } else {
        result = await supabase.from("biz_customers").insert(customerData);
      }

      if (result.error) throw result.error;

      setCustomerMessage(
        editingCustomer ? "Customer updated successfully." : "Customer added successfully."
      );
      setCustomerForm(emptyCustomer);
      setEditingCustomer(null);
      setShowCustomerForm(false);
      await loadCustomers();
    } catch (err) {
      setCustomerError(err?.message || "Could not save customer.");
    } finally {
      setCustomerSaving(false);
    }
  }

  async function deleteCustomer(customer) {
    if (!window.confirm(`Delete "${customer.name}"?`)) return;

    const { error: e } = await supabase.from("biz_customers")
      .delete()
      .eq("id", customer.id)
      .eq("company_id", profile.company_id);

    if (e) {
      setCustomerError(e.message);
    } else {
      setCustomerMessage("Customer deleted successfully.");
      await loadCustomers();
    }
  }

  // SUPPLIERS
  async function loadSuppliers() {
    if (!profile?.company_id) {
      setSupplierError("Company workspace was not found.");
      return;
    }

    setSupplierLoading(true);
    setSupplierError("");

    const { data, error: e } = await supabase.from("biz_suppliers")
      .select("*")
      .eq("company_id", profile.company_id)
      .order("created_at", { ascending: false });

    if (e) {
      setSupplierError(e.message);
      setSuppliers([]);
    } else {
      setSuppliers(data || []);
    }

    setSupplierLoading(false);
  }

  function openNewSupplierForm() {
    setEditingSupplier(null);
    setSupplierForm(emptySupplier);
    setSupplierError("");
    setSupplierMessage("");
    setShowSupplierForm(true);
  }

  function editSupplier(supplier) {
    setEditingSupplier(supplier);
    setSupplierForm({
      name: supplier.name || "",
      phone: supplier.phone || "",
      address: supplier.address || ""
    });
    setSupplierError("");
    setSupplierMessage("");
    setShowSupplierForm(true);
  }

  async function saveSupplier(e) {
    e.preventDefault();

    if (profile?.role !== "company_admin" || !profile?.company_id) {
      setSupplierError("Only a company administrator can manage suppliers.");
      return;
    }

    if (!supplierForm.name.trim()) {
      setSupplierError("Supplier name is required.");
      return;
    }

    const supplierData = {
      company_id: profile.company_id,
      name: supplierForm.name.trim(),
      phone: supplierForm.phone.trim() || null,
      address: supplierForm.address.trim() || null
    };

    setSupplierSaving(true);
    setSupplierError("");
    setSupplierMessage("");

    try {
      let result;

      if (editingSupplier) {
        result = await supabase.from("biz_suppliers")
          .update(supplierData)
          .eq("id", editingSupplier.id)
          .eq("company_id", profile.company_id);
      } else {
        result = await supabase.from("biz_suppliers").insert(supplierData);
      }

      if (result.error) throw result.error;

      setSupplierMessage(
        editingSupplier ? "Supplier updated successfully." : "Supplier added successfully."
      );
      setSupplierForm(emptySupplier);
      setEditingSupplier(null);
      setShowSupplierForm(false);
      await loadSuppliers();
    } catch (err) {
      setSupplierError(err?.message || "Could not save supplier.");
    } finally {
      setSupplierSaving(false);
    }
  }

  async function deleteSupplier(supplier) {
    if (!window.confirm(`Delete "${supplier.name}"?`)) return;

    setSupplierError("");
    setSupplierMessage("");

    const { error: e } = await supabase.from("biz_suppliers")
      .delete()
      .eq("id", supplier.id)
      .eq("company_id", profile.company_id);

    if (e) {
      setSupplierError(e.message);
    } else {
      setSupplierMessage("Supplier deleted successfully.");
      await loadSuppliers();
    }
  }

  // SALES AND INVOICE HISTORY
  async function loadSalesPage() {
    if (!profile?.company_id) {
      setSalesError("Company workspace was not found.");
      return;
    }

    setSalesLoading(true);
    setSalesError("");

    const [productResult, customerResult, salesResult] = await Promise.all([
      supabase.from("biz_products")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("name", { ascending: true }),

      supabase.from("biz_customers")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("name", { ascending: true }),

      supabase.from("biz_sales")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("created_at", { ascending: false })
    ]);

    if (productResult.error) {
      setSalesError(productResult.error.message);
    } else {
      setProducts(productResult.data || []);
    }

    if (customerResult.error) {
      setSalesError(customerResult.error.message);
    } else {
      setCustomers(customerResult.data || []);
    }

    if (salesResult.error) {
      setSalesError(salesResult.error.message);
      setSales([]);
    } else {
      setSales(salesResult.data || []);
    }

    setSalesLoading(false);
  }

  // DEBT MANAGEMENT
  async function loadDebts() {
    if (!profile?.company_id) return;

    setDebtsLoading(true);
    setDebtsError("");

    const { data, error: e } = await supabase
      .from("biz_debts")
      .select("*")
      .eq("company_id", profile.company_id)
      .order("created_at", { ascending: true });

    if (e) {
      setDebtsError(e.message);
      setDebts([]);
    } else {
      setDebts(data || []);
    }

    setDebtsLoading(false);
  }

  // Halkaan waxaan ku ururinaynaa deymihii macmiil kasta.
  function makeDebtGroups(sourceDebts = debts) {
    const groups = new Map();

    sourceDebts.forEach(debt => {
      const key = debt.customer_id || `unknown-${debt.id}`;

      if (!groups.has(key)) {
        groups.set(key, {
          customer_id: debt.customer_id,
          id: key,
          debts: [],
          original_amount: 0,
          paid_amount: 0,
          balance: 0,
          created_at: debt.created_at
        });
      }

      const group = groups.get(key);
      group.debts.push(debt);
      group.original_amount += Number(debt.original_amount || 0);
      group.paid_amount += Number(debt.paid_amount || 0);
      group.balance += Number(debt.balance || 0);

      if (
        new Date(debt.created_at).getTime() <
        new Date(group.created_at).getTime()
      ) {
        group.created_at = debt.created_at;
      }
    });

    return Array.from(groups.values()).map(group => ({
      ...group,
      debts: [...group.debts].sort(
        (a, b) => new Date(a.created_at) - new Date(b.created_at)
      )
    }));
  }

  async function openDebt(group) {
    setSelectedDebt(group);
    setPaymentAmount("");
    setPaymentMethod("Cash");
    setPaymentNote("");
    setDebtPayments([]);
    setDebtsError("");
    setPaymentsLoading(true);

    const debtIds = group.debts.map(debt => debt.id);

    if (!debtIds.length) {
      setPaymentsLoading(false);
      return;
    }

    const { data, error: e } = await supabase
      .from("biz_debt_payments")
      .select("*")
      .eq("company_id", profile.company_id)
      .in("debt_id", debtIds)
      .order("created_at", { ascending: false });

    if (e) {
      setDebtsError(e.message);
    } else {
      setDebtPayments(data || []);
    }

    setPaymentsLoading(false);
  }

  // Lacagta waxaa laga jarayaa deyntii ugu horraysay.
  async function saveDebtPayment(e) {
    e.preventDefault();

    if (!selectedDebt?.debts?.length) {
      setDebtsError("Select a customer debt first.");
      return;
    }

    const amount = Number(paymentAmount);
    const customerBalance = Number(selectedDebt.balance || 0);

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > customerBalance
    ) {
      setDebtsError("Enter a valid payment amount not exceeding the customer's total remaining debt.");
      return;
    }

    const openRows = [...selectedDebt.debts]
      .filter(debt => Number(debt.balance || 0) > 0)
      .sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

    // Hubi in dhammaan deymuhu leeyihiin sale_id ka hor inta aan lacag la qaadin.
    const missingSale = openRows.find(debt => !debt.sale_id);

    if (missingSale) {
      setDebtsError(
        "One or more debt records are not linked to a sale. No payment was made. Please check the debt records."
      );
      return;
    }

    setPaymentSaving(true);
    setDebtsError("");
    setDebtsMessage("");

    try {
      let remainingPayment = amount;
      let completedPayments = 0;

      for (const debt of openRows) {
        if (remainingPayment <= 0) break;

        const debtBalance = Number(debt.balance || 0);
        const amountForThisDebt = Math.min(remainingPayment, debtBalance);

        if (amountForThisDebt <= 0) continue;

        const { data, error: rpcError } = await supabase.rpc(
          "record_biz_debt_payment",
          {
            p_sale_id: debt.sale_id,
            p_amount: amountForThisDebt,
            p_payment_method: paymentMethod,
            p_note: paymentNote.trim() || null
          }
        );

        if (rpcError) {
          throw new Error(
            completedPayments > 0
              ? `Some payment was saved, but a later payment failed: ${rpcError.message}. Refresh the debt records to see the updated balance.`
              : rpcError.message
          );
        }

        if (!data?.success) {
          throw new Error("Payment could not be saved.");
        }

        remainingPayment -= amountForThisDebt;
        completedPayments++;
      }

      if (remainingPayment > 0.001) {
        throw new Error("The full payment could not be allocated.");
      }

      setDebtsMessage("Customer payment saved successfully.");
      setPaymentAmount("");
      setPaymentNote("");

      await loadDebts();
      await loadSalesPage();
      await loadDashboard();

      const { data: refreshedDebts, error: refreshError } = await supabase
        .from("biz_debts")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("created_at", { ascending: true });

      if (refreshError) throw refreshError;

      setDebts(refreshedDebts || []);

      const updatedGroup = makeDebtGroups(refreshedDebts || [])
        .find(item => item.customer_id === selectedDebt.customer_id);

      if (updatedGroup) {
        await openDebt(updatedGroup);
      } else {
        setSelectedDebt(null);
      }
    } catch (err) {
      setDebtsError(err?.message || "Could not save debt payment.");
      await loadDebts();
    } finally {
      setPaymentSaving(false);
    }
  }

  const saleGrossTotal = saleItems.reduce((sum, item) => {
    return sum + Number(item.unit_price || 0) * Number(item.quantity || 0);
  }, 0);

  const salePaidAmount = Number(salePaid || 0);
  const saleDiscount = 0;
  const saleFinalTotal = saleGrossTotal;
  const saleRemaining = Math.max(0, saleGrossTotal - salePaidAmount);

  function addSaleProduct(product) {
    if (Number(product.stock_quantity) <= 0) {
      setSalesError(`${product.name} is out of stock.`);
      return;
    }

    setSalesError("");
    setSalesMessage("");

    setSaleItems(current => {
      const existing = current.find(item => item.product_id === product.id);

      if (existing) {
        if (existing.quantity >= Number(product.stock_quantity)) {
          setSalesError(`Only ${product.stock_quantity} units of ${product.name} are available.`);
          return current;
        }

        return current.map(item =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          product_id: product.id,
          quantity: 1,
          unit_price: Number(product.selling_price || 0)
        }
      ];
    });
  }

  function changeSaleQuantity(productId, quantityValue) {
    const quantity = Number(quantityValue);
    const product = products.find(p => p.id === productId);

    if (!product) return;

    if (!Number.isInteger(quantity) || quantity < 1) {
      setSaleItems(current => current.filter(item => item.product_id !== productId));
      return;
    }

    if (quantity > Number(product.stock_quantity)) {
      setSalesError(`Only ${product.stock_quantity} units are available for ${product.name}.`);
      return;
    }

    setSalesError("");
    setSaleItems(current => current.map(item =>
      item.product_id === productId ? { ...item, quantity } : item
    ));
  }

  function changeSalePrice(productId, priceValue) {
    setSaleItems(current => current.map(item =>
      item.product_id === productId
        ? { ...item, unit_price: priceValue }
        : item
    ));
  }

  function removeSaleItem(productId) {
    setSaleItems(current =>
      current.filter(item => item.product_id !== productId)
    );
  }

  async function saveSale(e) {
    e.preventDefault();

    if (profile?.role !== "company_admin" || !profile?.company_id) {
      setSalesError("Only a company administrator can make sales.");
      return;
    }

    if (saleItems.length === 0) {
      setSalesError("Please add at least one product.");
      return;
    }

    for (const item of saleItems) {
      const price = Number(item.unit_price);

      if (!Number.isFinite(price) || price < 0 || item.unit_price === "") {
        setSalesError("Enter a valid selling price for every product.");
        return;
      }
    }

    const paid = Number(salePaid);

    if (
      salePaid === "" ||
      !Number.isFinite(paid) ||
      paid < 0 ||
      paid > saleGrossTotal
    ) {
      setSalesError("Enter a valid amount received. It cannot exceed the sale total.");
      return;
    }

    if (paid === 0 && !saleCustomer) {
      setSalesError("Select a customer when making a fully unpaid sale.");
      return;
    }

    if (paid < saleGrossTotal && !saleCustomer) {
      setSalesError("Select a customer for a credit sale.");
      return;
    }

    for (const item of saleItems) {
      const product = products.find(p => p.id === item.product_id);

      if (!product || item.quantity > Number(product.stock_quantity)) {
        setSalesError(`Stock is not enough for ${product?.name || "one product"}. Refresh and try again.`);
        return;
      }
    }

    setSalesSaving(true);
    setSalesError("");
    setSalesMessage("");
    setLastReceipt(null);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "create_biz_sale",
        {
          p_customer_id: saleCustomer || null,
          p_paid_amount: paid,
          p_payment_method: salePayment,
          p_items: saleItems.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: Number(item.unit_price)
          }))
        }
      );

      if (rpcError) throw rpcError;
      if (!data?.success) throw new Error("Sale could not be completed.");

      setLastReceipt(data);
      setSalesMessage("Sale completed successfully. Invoice created automatically.");
      setSaleItems([]);
      setSaleCustomer("");
      setSalePaid("");
      setSalePayment("Cash");
      setSaleSearch("");

      await loadSalesPage();
      await loadDashboard();
      await loadDebts();
    } catch (err) {
      setSalesError(err?.message || "Could not complete sale.");
    } finally {
      setSalesSaving(false);
    }
  }

  function printInvoice(sale) {
    const customer = customerName(sale);
    const status = invoiceStatus(sale);
    const date = sale.created_at
      ? new Date(sale.created_at).toLocaleString()
      : "—";

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the invoice.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${sale.receipt_number || ""}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body { font-family: Arial,sans-serif;color:#172033;padding:35px;max-width:800px;margin:auto; }
          .top { display:flex;justify-content:space-between;border-bottom:2px solid #172033;padding-bottom:20px; }
          h1 { margin:0;font-size:28px; }
          .muted { color:#64748b; }
          .details { margin:30px 0;line-height:1.8; }
          table { width:100%;border-collapse:collapse;margin-top:25px; }
          td { padding:12px 8px;border-bottom:1px solid #ddd; }
          .right { text-align:right; }
          .total { font-weight:bold;font-size:18px; }
          .status { margin-top:20px;font-weight:bold; }
          .footer { margin-top:55px;text-align:center;color:#64748b; }
          @media print { body { padding:10px; } }
        </style>
      </head>
      <body>
        <div class="top">
          <div><h1>DALXE CREATIVE</h1><p class="muted">Business Invoice</p></div>
          <div class="right"><h2>INVOICE</h2><b>${sale.receipt_number || "Sale"}</b></div>
        </div>
        <div class="details">
          <b>Customer:</b> ${customer}<br>
          <b>Date:</b> ${date}<br>
          <b>Invoice number:</b> ${sale.receipt_number || "—"}
        </div>
        <table>
          <tr><td>Total</td><td class="right">${money(sale.total_amount)}</td></tr>
          <tr><td>Discount</td><td class="right">${money(sale.discount_amount)}</td></tr>
          <tr><td>Amount Paid</td><td class="right">${money(sale.paid_amount)}</td></tr>
          <tr class="total"><td>Remaining Balance</td><td class="right">${money(sale.balance)}</td></tr>
        </table>
        <p class="status">Payment Status: ${status}</p>
        <div class="footer">Thank you for your business.<br>DALXE CREATIVE</div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `);

    printWindow.document.close();
  }

  async function signIn(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const { error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      if (signInError) throw signInError;
    } catch (err) {
      setError(err.message || "Email or password is incorrect");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
    setCompanies([]);
    setProducts([]);
    setCustomers([]);
    setSuppliers([]);
    setSales([]);
    setDebts([]);
    setSelectedInvoice(null);
    setSelectedDebt(null);
    setProfileError("");
  }

  if (checking) {
    return <div className="loading">DALXE CREATIVE <span>Loading...</span></div>;
  }

  if (!session) {
    return (
      <main className="login-wrap">
        <section className="login-card">
          <div className="brand-mark">D</div>
          <p className="eyebrow">BUSINESS MANAGEMENT PLATFORM</p>
          <h1>Welcome to <span>DALXE</span></h1>
          <p className="muted">Sign in to manage your business workspace.</p>

          <form onSubmit={signIn}>
            <label>Email address</label>
            <input type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your Gmail" autoComplete="email" required />

            <label>Password</label>
            <input type="password" value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password" required />

            {error && <div className="error">{error}</div>}
            <button className="primary full" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="login-foot">
            <ShieldCheck size={15}/> Secure access powered by Supabase
          </p>
        </section>
      </main>
    );
  }

  const statsCards = [
    ["Companies", stats.companies, Building2, "Registered workspaces"],
    ["Customers", stats.customers, Users, "Customer records"],
    ["Products", stats.products, Package, "Inventory items"],
    ["Sales", stats.sales, ShoppingCart, "Sales records"]
  ];

  const filteredProducts = products.filter(product =>
    `${product.name || ""} ${product.sku || ""}`
      .toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredCustomers = customers.filter(customer =>
    `${customer.name || ""} ${customer.phone || ""}`
      .toLowerCase().includes(customerSearch.toLowerCase())
  );

  const filteredSuppliers = suppliers.filter(supplier =>
    `${supplier.name || ""} ${supplier.phone || ""}`
      .toLowerCase().includes(supplierSearch.toLowerCase())
  );

  const availableSaleProducts = products.filter(product =>
    Number(product.stock_quantity) > 0 &&
    `${product.name || ""} ${product.sku || ""}`
      .toLowerCase().includes(saleSearch.toLowerCase())
  );

  const filteredInvoices = sales.filter(sale => {
    const text = `${sale.receipt_number || ""} ${customerName(sale)} ${invoiceStatus(sale)}`.toLowerCase();
    return text.includes(invoiceSearch.toLowerCase());
  });

  const debtGroups = makeDebtGroups();

  const filteredDebts = debtGroups.filter(group => {
    const customer = customers.find(c => c.id === group.customer_id);
    const debtText = group.debts.map(debt => {
      const sale = sales.find(s => s.id === debt.sale_id);
      return `${debt.description || ""} ${sale?.receipt_number || ""} ${debt.status || ""}`;
    }).join(" ");

    const text = `${customer?.name || "Unknown Customer"} ${customer?.phone || ""} ${debtText}`.toLowerCase();
    return text.includes(debtSearch.toLowerCase());
  });

  const totalDebtBalance = debts.reduce((sum, d) => sum + Number(d.balance || 0), 0);
  const totalDebtPaid = debts.reduce((sum, d) => sum + Number(d.paid_amount || 0), 0);
  const unpaidDebts = debtGroups.filter(group => Number(group.balance || 0) > 0);

  return (
    <div className="app-shell">
      {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}

      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark small">D</div>
          <div><b>DALXE</b><small>CREATIVE</small></div>
          <button className="close-menu" onClick={() => setMobileOpen(false)}><X /></button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={page === label ? "nav-item active" : "nav-item"}
              onClick={() => {
                setPage(label);
                setMobileOpen(false);
                setCompanyMessage("");
                setCompanyError("");
                setProductMessage("");
                setProductError("");
                setCustomerMessage("");
                setCustomerError("");
                setSupplierMessage("");
                setSupplierError("");
                setSalesMessage("");
                setSalesError("");
                setDebtsMessage("");
                setDebtsError("");
                setSelectedInvoice(null);
                setSelectedDebt(null);
              }}
            >
              <Icon size={18}/><span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure"><ShieldCheck size={17}/><span>Protected workspace</span></div>
          <button className="nav-item logout" onClick={signOut}>
            <LogOut size={18}/> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileOpen(true)}><Menu /></button>
          <div className="crumb">DALXE CREATIVE <span>/</span> {page}</div>
          <div className="top-actions">
            <button className="icon-btn" aria-label="Search"><Search size={18}/></button>
            <button className="icon-btn" aria-label="Notifications"><Bell size={18}/></button>
            <div className="avatar">
              {(profile?.full_name || session.user.email || "D").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">OVERVIEW</p>
              <h1>{page === "Dashboard" ? "Business dashboard" : page}</h1>
              <p className="muted">Manage your operations from one simple workspace.</p>
            </div>
            <button className="outline" onClick={loadDashboard}><RefreshCw size={16}/> Refresh</button>
          </div>

          {page === "Dashboard" ? (
            <>
              <div className="welcome-banner">
                <div>
                  <p>YOUR BUSINESS, ORGANIZED</p>
                  <h2>Everything in one place.</h2>
                  <span>Track companies, customers, stock and sales with DALXE CREATIVE.</span>
                </div>
                <div className="banner-icon"><CircleDollarSign size={48}/></div>
              </div>

              <div className="stats-grid">
                {statsCards.map(([name, value, Icon, desc]) => (
                  <article className="stat-card" key={name}>
                    <div className="stat-top"><span>{name}</span><div className="stat-icon"><Icon size={19}/></div></div>
                    <strong>{value}</strong><small>{desc}</small>
                  </article>
                ))}
              </div>

              <section className="panel">
                <div className="panel-head">
                  <div><h3>Welcome back</h3><p className="muted">Your DALXE CREATIVE account is connected.</p></div>
                  <span className="status"><i/> Connected</span>
                </div>
                {profileError && <div className="error">Profile could not be loaded: {profileError}</div>}
                <div className="profile-line">
                  <div className="profile-icon"><Wallet/></div>
                  <div>
                    <b>{profile?.full_name || session.user.email || "DALXE"}</b>
                    <small>{profile?.role || "Account"}{profile?.company_id ? " · Company workspace" : " · Platform workspace"}</small>
                    <small>User ID: {session.user.id}</small>
                  </div>
                </div>
              </section>
            </>
          ) : page === "Companies" ? (
            <section className="panel">
              <div className="panel-head">
                <div><h3>Company Management</h3><p className="muted">Register and manage business workspaces.</p></div>
                {profile?.role === "super_admin" && (
                  <button className="primary" onClick={() => {
                    setShowCompanyForm(!showCompanyForm);
                    setCompanyError("");
                    setCompanyMessage("");
                  }}><Plus size={17}/> Add Company</button>
                )}
              </div>

              {profile?.role !== "super_admin" ? (
                <div className="error">Only Super Admin can manage companies.</div>
              ) : (
                <>
                  {companyMessage && <div className="status">{companyMessage}</div>}
                  {companyError && <div className="error">{companyError}</div>}

                  {showCompanyForm && (
                    <form className="company-form" onSubmit={addCompany}>
                      <h3>Register New Company</h3>
                      <p className="muted">Create the company's login account and workspace.</p>
                      <label>Company Name *</label>
                      <input value={companyForm.name} onChange={e => setCompanyForm({...companyForm,name:e.target.value})} required placeholder="Enter company name"/>
                      <label>Company Gmail *</label>
                      <input type="email" value={companyForm.email} onChange={e => setCompanyForm({...companyForm,email:e.target.value})} required placeholder="company@gmail.com" autoComplete="off"/>
                      <label>Company Login Password *</label>
                      <input type="password" value={companyForm.password} onChange={e => setCompanyForm({...companyForm,password:e.target.value})} required minLength={8} placeholder="Minimum 8 characters" autoComplete="new-password"/>
                      <label>Phone Number</label>
                      <input value={companyForm.phone} onChange={e => setCompanyForm({...companyForm,phone:e.target.value})} placeholder="Enter phone number"/>
                      <label>Address</label>
                      <input value={companyForm.address} onChange={e => setCompanyForm({...companyForm,address:e.target.value})} placeholder="Enter company address"/>
                      <label>Base Currency</label>
                      <input value={companyForm.baseCurrent} onChange={e => setCompanyForm({...companyForm,baseCurrent:e.target.value})} placeholder="Example: USD"/>
                      <div className="form-actions">
                        <button type="submit" className="primary" disabled={companySaving}>{companySaving ? "Creating account..." : "Register Company"}</button>
                        <button type="button" className="outline" onClick={() => setShowCompanyForm(false)}>Cancel</button>
                      </div>
                    </form>
                  )}

                  <div className="companies-list">
                    <div className="panel-head">
                      <h3>Registered Companies</h3>
                      <button className="outline" onClick={loadCompanies} disabled={companyLoading}><RefreshCw size={15}/> Refresh</button>
                    </div>
                    {companyLoading ? <p className="muted">Loading companies...</p> :
                      companies.length === 0 ? <p className="muted">No companies registered yet.</p> :
                      companies.map(company => (
                        <article className="profile-line" key={company.id}>
                          <div className="profile-icon"><Building/></div>
                          <div>
                            <b>{company.name}</b>
                            <small>{company.email || "No email"} · {company.phone || "No phone"}</small>
                            <small>{company.adress || "No address"} · {company.base_currency || "No currency"}</small>
                          </div>
                        </article>
                      ))}
                  </div>
                </>
              )}
            </section>
          ) : page === "Inventory" ? (
            <section className="panel">
              <div className="panel-head">
                <div><h3>Inventory Management</h3><p className="muted">Add, update and manage your company's products and stock.</p></div>
                {profile?.role === "company_admin" && <button className="primary" onClick={openNewProductForm}><Plus size={17}/> Add Product</button>}
              </div>

              {profile?.role !== "company_admin" ? <div className="error">Inventory is managed from a company administrator account.</div> : (
                <>
                  {productMessage && <div className="status">{productMessage}</div>}
                  {productError && <div className="error">{productError}</div>}

                  {showProductForm && (
                    <form className="company-form" onSubmit={saveProduct}>
                      <h3>{editingProduct ? "Edit Product" : "Add New Product"}</h3>
                      <label>Product Name *</label>
                      <input value={productForm.name} onChange={e => setProductForm({...productForm,name:e.target.value})} required placeholder="Example: Shirt"/>
                      <label>Product Number / SKU</label>
                      <input value={productForm.sku} onChange={e => setProductForm({...productForm,sku:e.target.value})} placeholder="Optional product code"/>
                      <label>Description</label>
                      <input value={productForm.description} onChange={e => setProductForm({...productForm,description:e.target.value})} placeholder="Product details"/>
                      <label>Purchase Price *</label>
                      <input type="number" min="0" step="0.01" value={productForm.cost_price} onChange={e => setProductForm({...productForm,cost_price:e.target.value})} required/>
                      <label>Selling Price *</label>
                      <input type="number" min="0" step="0.01" value={productForm.selling_price} onChange={e => setProductForm({...productForm,selling_price:e.target.value})} required/>
                      <label>Quantity in Stock *</label>
                      <input type="number" min="0" step="1" value={productForm.stock_quantity} onChange={e => setProductForm({...productForm,stock_quantity:e.target.value})} required/>
                      <label>Low Stock Alert</label>
                      <input type="number" min="0" step="1" value={productForm.low_stock_alert} onChange={e => setProductForm({...productForm,low_stock_alert:e.target.value})}/>
                      <div className="form-actions">
                        <button className="primary" type="submit" disabled={productSaving}><Save size={16}/>{productSaving ? "Saving..." : editingProduct ? "Update Product" : "Save Product"}</button>
                        <button className="outline" type="button" onClick={() => {setShowProductForm(false);setEditingProduct(null);setProductForm(emptyProduct);}}>Cancel</button>
                      </div>
                    </form>
                  )}

                  <div className="companies-list">
                    <div className="panel-head">
                      <h3>Products ({products.length})</h3>
                      <button className="outline" onClick={loadProducts} disabled={productLoading}><RefreshCw size={15}/> Refresh</button>
                    </div>
                    <input value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Search product name or code..."/>
                    {productLoading ? <p className="muted">Loading products...</p> :
                      filteredProducts.length === 0 ? <p className="muted">No products found. Add your first product.</p> :
                      filteredProducts.map(product => (
                        <article className="profile-line" key={product.id}>
                          <div className="profile-icon"><Package/></div>
                          <div style={{flex:1,minWidth:0}}>
                            <b>{product.name}</b>
                            <small>Code: {product.sku || "—"} · Stock: {product.stock_quantity}</small>
                            <small>Purchase: {money(product.cost_price)} · Selling: {money(product.selling_price)}</small>
                            <small>{product.stock_quantity <= product.low_stock_alert ? "Low stock warning" : "Stock available"}</small>
                          </div>
                          <div style={{display:"flex",gap:8}}>
                            <button className="outline" onClick={() => openEditProductForm(product)}><Pencil size={16}/></button>
                            <button className="outline" onClick={() => deleteProduct(product)}><Trash2 size={16}/></button>
                          </div>
                        </article>
                      ))}
                  </div>
                </>
              )}
            </section>
          ) : page === "Customers" ? (
            <section className="panel">
              <div className="panel-head">
                <div><h3>Customer Management</h3><p className="muted">Manage your business customers and their contact details.</p></div>
                {profile?.role === "company_admin" && <button className="primary" onClick={openNewCustomerForm}><Plus size={17}/> Add Customer</button>}
              </div>

              {profile?.role !== "company_admin" ? <div className="error">Customers are managed from a company administrator account.</div> : (
                <>
                  {customerMessage && <div className="status">{customerMessage}</div>}
                  {customerError && <div className="error">{customerError}</div>}

                  {showCustomerForm && (
                    <form className="company-form" onSubmit={saveCustomer}>
                      <h3>{editingCustomer ? "Edit Customer" : "Add New Customer"}</h3>
                      <label>Customer Name *</label>
                      <input value={customerForm.name} onChange={e => setCustomerForm({...customerForm,name:e.target.value})} required placeholder="Enter customer name"/>
                      <label>Phone Number</label>
                      <input type="tel" value={customerForm.phone} onChange={e => setCustomerForm({...customerForm,phone:e.target.value})} placeholder="Enter phone number"/>
                      <label>Address</label>
                      <input value={customerForm.address} onChange={e => setCustomerForm({...customerForm,address:e.target.value})} placeholder="Enter customer address"/>
                      <div className="form-actions">
                        <button className="primary" type="submit" disabled={customerSaving}><Save size={16}/>{customerSaving ? "Saving..." : editingCustomer ? "Update Customer" : "Save Customer"}</button>
                        <button className="outline" type="button" onClick={() => {setShowCustomerForm(false);setEditingCustomer(null);setCustomerForm(emptyCustomer);}}>Cancel</button>
                      </div>
                    </form>
                  )}

                  <div className="companies-list">
                    <div className="panel-head">
                      <h3>Customers ({customers.length})</h3>
                      <button className="outline" onClick={loadCustomers} disabled={customerLoading}><RefreshCw size={15}/> Refresh</button>
                    </div>
                    <input value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} placeholder="Search customer name or phone..."/>
                    {customerLoading ? <p className="muted">Loading customers...</p> :
                      filteredCustomers.length === 0 ? <p className="muted">No customers found. Add your first customer.</p> :
                      filteredCustomers.map(customer => (
                        <article className="profile-line" key={customer.id}>
                          <div className="profile-icon"><Users/></div>
                          <div style={{flex:1,minWidth:0}}>
                            <b>{customer.name}</b>
                            <small>{customer.phone || "No phone number"}</small>
                            <small>{customer.address || "No address"}</small>
                          </div>
                          <div style={{display:"flex",gap:8}}>
                            <button className="outline" onClick={() => editCustomer(customer)}><Pencil size={16}/></button>
                            <button className="outline" onClick={() => deleteCustomer(customer)}><Trash2 size={16}/></button>
                          </div>
                        </article>
                      ))}
                  </div>
                </>
              )}
            </section>
          ) : page === "Suppliers" ? (
            <section className="panel">
              <div className="panel-head">
                <div><h3>Supplier Management</h3><p className="muted">Manage the people and businesses that supply your products.</p></div>
                {profile?.role === "company_admin" && <button className="primary" onClick={openNewSupplierForm}><Plus size={17}/> Add Supplier</button>}
              </div>

              {profile?.role !== "company_admin" ? <div className="error">Suppliers are managed from a company administrator account.</div> : (
                <>
                  {supplierMessage && <div className="status">{supplierMessage}</div>}
                  {supplierError && <div className="error">{supplierError}</div>}

                  {showSupplierForm && (
                    <form className="company-form" onSubmit={saveSupplier}>
                      <h3>{editingSupplier ? "Edit Supplier" : "Add New Supplier"}</h3>
                      <label>Supplier Name *</label>
                      <input value={supplierForm.name} onChange={e => setSupplierForm({...supplierForm,name:e.target.value})} required placeholder="Enter supplier or business name"/>
                      <label>Phone Number</label>
                      <input type="tel" value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm,phone:e.target.value})} placeholder="Enter supplier phone number"/>
                      <label>Address</label>
                      <input value={supplierForm.address} onChange={e => setSupplierForm({...supplierForm,address:e.target.value})} placeholder="Enter supplier address"/>
                      <div className="form-actions">
                        <button className="primary" type="submit" disabled={supplierSaving}><Save size={16}/>{supplierSaving ? "Saving..." : editingSupplier ? "Update Supplier" : "Save Supplier"}</button>
                        <button className="outline" type="button" onClick={() => {setShowSupplierForm(false);setEditingSupplier(null);setSupplierForm(emptySupplier);}}>Cancel</button>
                      </div>
                    </form>
                  )}

                  <div className="companies-list">
                    <div className="panel-head">
                      <h3>Suppliers ({suppliers.length})</h3>
                      <button className="outline" onClick={loadSuppliers} disabled={supplierLoading}><RefreshCw size={15}/> Refresh</button>
                    </div>
                    <input value={supplierSearch} onChange={e => setSupplierSearch(e.target.value)} placeholder="Search supplier name or phone..."/>
                    {supplierLoading ? <p className="muted">Loading suppliers...</p> :
                      filteredSuppliers.length === 0 ? <p className="muted">No suppliers found. Add your first supplier.</p> :
                      filteredSuppliers.map(supplier => (
                        <article className="profile-line" key={supplier.id}>
                          <div className="profile-icon"><Truck/></div>
                          <div style={{flex:1,minWidth:0}}>
                            <b>{supplier.name}</b>
                            <small>{supplier.phone || "No phone number"}</small>
                            <small>{supplier.address || "No address"}</small>
                          </div>
                          <div style={{display:"flex",gap:8}}>
                            <button className="outline" onClick={() => editSupplier(supplier)}><Pencil size={16}/></button>
                            <button className="outline" onClick={() => deleteSupplier(supplier)}><Trash2 size={16}/></button>
                          </div>
                        </article>
                      ))}
                  </div>
                </>
              )}
            </section>
          ) : page === "Sales" ? (
            <section className="panel">
              <div className="panel-head">
                <div><h3>Sales & Checkout</h3><p className="muted">Choose products, set prices and record payments or customer debt.</p></div>
                <button className="outline" onClick={loadSalesPage} disabled={salesLoading}><RefreshCw size={15}/> Refresh</button>
              </div>

              {profile?.role !== "company_admin" ? <div className="error">Sales are managed from a company administrator account.</div> : (
                <>
                  {salesMessage && <div className="status">{salesMessage}</div>}
                  {salesError && <div className="error">{salesError}</div>}

                  {lastReceipt && (
                    <div className="panel" style={{border:"1px solid #16a34a",marginBottom:20}}>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <ShieldCheck color="green" size={24}/>
                        <div><h3>Sale completed!</h3><p className="muted">Invoice / Receipt: {lastReceipt.receipt_number}</p></div>
                      </div>
                      <div className="profile-line" style={{display:"flex",flexWrap:"wrap",gap:15}}>
                        <div style={{flex:"1 1 120px"}}><small>Total</small><h3>{money(lastReceipt.total)}</h3></div>
                        <div style={{flex:"1 1 120px"}}><small>Paid</small><h3>{money(lastReceipt.paid)}</h3></div>
                        <div style={{flex:"1 1 120px"}}><small>Remaining Debt</small><h3>{money(lastReceipt.balance)}</h3></div>
                      </div>
                      <p className="muted">Your invoice is available in Invoices. Any remaining amount is recorded in Debts.</p>
                      <button className="outline" onClick={() => setPage("Invoices")}><FileText size={16}/> Open Invoice History</button>
                    </div>
                  )}

                  <div className="company-form">
                    <h3>1. Select Products</h3>
                    <p className="muted">The Inventory price is the default. You can change it for each sale below.</p>
                    <input value={saleSearch} onChange={e => setSaleSearch(e.target.value)} placeholder="Search product name or code..."/>

                    {salesLoading ? <p className="muted">Loading inventory...</p> :
                      availableSaleProducts.length === 0 ? <p className="muted">No products available in stock.</p> :
                      <div className="companies-list">
                        {availableSaleProducts.map(product => {
                          const selected = saleItems.find(item => item.product_id === product.id);
                          return (
                            <article className="profile-line" key={product.id}>
                              <div className="profile-icon"><Package/></div>
                              <div style={{flex:1,minWidth:0}}>
                                <b>{product.name}</b>
                                <small>Code: {product.sku || "—"}</small>
                                <small>Price: {money(product.selling_price)} · Stock: {product.stock_quantity}</small>
                              </div>
                              <button className="primary" type="button" onClick={() => addSaleProduct(product)} disabled={!!selected && selected.quantity >= Number(product.stock_quantity)}>
                                <Plus size={16}/>{selected ? "Add more" : "Add"}
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    }
                  </div>

                  <form className="company-form" onSubmit={saveSale}>
                    <h3>2. Sale Items</h3>
                    {saleItems.length === 0 ? <p className="muted">No products added yet. Select products above.</p> :
                      saleItems.map(item => {
                        const product = products.find(p => p.id === item.product_id);
                        if (!product) return null;

                        return (
                          <article className="profile-line" key={item.product_id}>
                            <div style={{flex:1,minWidth:0}}>
                              <b>{product.name}</b>
                              <small>Inventory price: {money(product.selling_price)}</small>
                              <label style={{display:"block",marginTop:8}}>Your selling price</label>
                              <input type="number" min="0" step="0.01" value={item.unit_price} onChange={e => changeSalePrice(item.product_id,e.target.value)} style={{width:130}}/>
                              <small>Available before sale: {product.stock_quantity}</small>
                            </div>
                            <div style={{display:"flex",alignItems:"center",gap:6}}>
                              <button type="button" className="outline" onClick={() => changeSaleQuantity(item.product_id,item.quantity-1)}><Minus size={15}/></button>
                              <input type="number" min="1" max={product.stock_quantity} step="1" value={item.quantity} onChange={e => changeSaleQuantity(item.product_id,e.target.value)} style={{width:65,textAlign:"center"}}/>
                              <button type="button" className="outline" disabled={item.quantity >= Number(product.stock_quantity)} onClick={() => changeSaleQuantity(item.product_id,item.quantity+1)}><Plus size={15}/></button>
                              <button type="button" className="outline" onClick={() => removeSaleItem(item.product_id)}><Trash2 size={16}/></button>
                            </div>
                            <b>{money(Number(item.unit_price || 0)*item.quantity)}</b>
                          </article>
                        );
                      })}

                    <div className="profile-line" style={{flexWrap:"wrap",gap:15}}>
                      <div style={{flex:"1 1 120px"}}><small>Total</small><h3>{money(saleGrossTotal)}</h3></div>
                      <div style={{flex:"1 1 120px"}}><small>Paid</small><h3>{money(salePaidAmount)}</h3></div>
                      <div style={{flex:"1 1 120px"}}><small>Remaining Debt</small><h3>{money(saleRemaining)}</h3></div>
                    </div>

                    <h3>3. Customer & Payment</h3>
                    <label>Customer {saleRemaining > 0 ? "*" : "(Optional)"}</label>
                    <select value={saleCustomer} onChange={e => setSaleCustomer(e.target.value)}>
                      <option value="">Walk-in / No Customer</option>
                      {customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}{customer.phone ? ` — ${customer.phone}` : ""}</option>)}
                    </select>

                    <label>Payment Method</label>
                    <select value={salePayment} onChange={e => setSalePayment(e.target.value)}>
                      <option value="Cash">Cash</option>
                      <option value="Mobile Money">Mobile Money</option>
                      <option value="Bank">Bank</option>
                      <option value="Other">Other</option>
                    </select>

                    <label>Amount Paid</label>
                    <input type="number" min="0" max={saleGrossTotal} step="0.01" value={salePaid} onChange={e => setSalePaid(e.target.value)} placeholder={`Amount received. Total: ${saleGrossTotal.toFixed(2)}`}/>

                    <div className="profile-line" style={{flexWrap:"wrap",gap:15}}>
                      <div style={{flex:"1 1 120px"}}><small>Total</small><h3>{money(saleGrossTotal)}</h3></div>
                      <div style={{flex:"1 1 120px"}}><small>Paid</small><h3>{money(salePaidAmount)}</h3></div>
                      <div style={{flex:"1 1 120px"}}><small>Remaining</small><h3>{money(saleRemaining)}</h3></div>
                    </div>

                    <div className="form-actions">
                      <button className="primary" type="submit" disabled={salesSaving || saleItems.length === 0 || saleGrossTotal <= 0}>
                        <ShoppingCart size={17}/>{salesSaving ? "Processing sale..." : "Complete Sale"}
                      </button>
                      <button className="outline" type="button" onClick={() => {
                        setSaleItems([]);
                        setSaleCustomer("");
                        setSalePaid("");
                        setSalePayment("Cash");
                        setSalesError("");
                      }}>Clear Sale</button>
                    </div>
                  </form>

                  <div className="companies-list">
                    <div className="panel-head"><div><h3>Recent Sales</h3><p className="muted">Your latest sales.</p></div></div>
                    {salesLoading ? <p className="muted">Loading sales...</p> :
                      sales.length === 0 ? <p className="muted">No sales recorded yet.</p> :
                      sales.slice(0,30).map(sale => (
                        <article className="profile-line" key={sale.id}>
                          <div className="profile-icon"><FileText/></div>
                          <div style={{flex:1,minWidth:0}}>
                            <b>{sale.receipt_number || "Sale"}</b>
                            <small>{customerName(sale)}</small>
                            <small>{new Date(sale.created_at).toLocaleString()}</small>
                            <small>Paid: {money(sale.paid_amount)} · Balance: {money(sale.balance)}</small>
                          </div>
                          <div style={{textAlign:"right"}}><b>{money(sale.total_amount)}</b><small>{invoiceStatus(sale)}</small></div>
                        </article>
                      ))}
                  </div>
                </>
              )}
            </section>
          ) : page === "Debts" ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>Debt Management</h3>
                  <p className="muted">Customer debts are grouped together. Every new debt is added to the same customer total.</p>
                </div>
                <button className="outline" onClick={async () => {await loadDebts();await loadSalesPage();}} disabled={debtsLoading}>
                  <RefreshCw size={15}/> Refresh
                </button>
              </div>

              {profile?.role !== "company_admin" ? (
                <div className="error">Debts are available from a company administrator account.</div>
              ) : (
                <>
                  {debtsMessage && <div className="status">{debtsMessage}</div>}
                  {debtsError && <div className="error">{debtsError}</div>}

                  <div className="stats-grid">
                    <article className="stat-card">
                      <div className="stat-top"><span>Total Remaining Debt</span><Wallet size={19}/></div>
                      <strong>{money(totalDebtBalance)}</strong>
                      <small>All customers' remaining balances</small>
                    </article>
                    <article className="stat-card">
                      <div className="stat-top"><span>Total Collected</span><ShieldCheck size={19}/></div>
                      <strong>{money(totalDebtPaid)}</strong>
                      <small>Payments against debts</small>
                    </article>
                    <article className="stat-card">
                      <div className="stat-top"><span>Customers with Debt</span><HandCoins size={19}/></div>
                      <strong>{unpaidDebts.length}</strong>
                      <small>Customers with remaining balances</small>
                    </article>
                  </div>

                  <input value={debtSearch} onChange={e => setDebtSearch(e.target.value)} placeholder="Search customer name, phone or receipt..."/>

                  {selectedDebt && (
                    <div className="company-form">
                      <div className="panel-head">
                        <div>
                          <h3>Customer Debt Details</h3>
                          <p className="muted">{debtCustomerName(selectedDebt)}</p>
                        </div>
                        <button className="outline" onClick={() => {setSelectedDebt(null);setDebtPayments([]);}}>
                          <X size={16}/> Close
                        </button>
                      </div>

                      <div className="profile-line" style={{flexWrap:"wrap",gap:15}}>
                        <div style={{flex:"1 1 130px"}}><small>Total Original Debt</small><h3>{money(selectedDebt.original_amount)}</h3></div>
                        <div style={{flex:"1 1 130px"}}><small>Total Paid</small><h3>{money(selectedDebt.paid_amount)}</h3></div>
                        <div style={{flex:"1 1 130px"}}><small>Total Remaining</small><h3>{money(selectedDebt.balance)}</h3></div>
                      </div>

                      <div className="companies-list">
                        <h3>All Debt Transactions ({selectedDebt.debts.length})</h3>
                        {selectedDebt.debts.map((debt, index) => {
                          const sale = sales.find(s => s.id === debt.sale_id);
                          return (
                            <article className="profile-line" key={debt.id}>
                              <div className="profile-icon"><FileText/></div>
                              <div style={{flex:1,minWidth:0}}>
                                <b>Debt #{index + 1} · {money(debt.original_amount)}</b>
                                <small>{sale?.receipt_number || debt.description || "Credit sale"}</small>
                                <small>Taken: {new Date(debt.created_at).toLocaleString()}</small>
                                <small>Paid: {money(debt.paid_amount)} · Remaining: {money(debt.balance)}</small>
                              </div>
                              <div style={{textAlign:"right"}}>
                                <b>{money(debt.balance)}</b>
                                <small>{Number(debt.balance) <= 0 ? "Paid" : Number(debt.paid_amount) > 0 ? "Partial" : "Unpaid"}</small>
                              </div>
                            </article>
                          );
                        })}
                      </div>

                      {Number(selectedDebt.balance) > 0 && (
                        <form onSubmit={saveDebtPayment}>
                          <h3>Receive Customer Payment</h3>
                          <p className="muted">Payment will first clear the oldest debt, then move to newer debts if money remains.</p>
                          <label>Payment Amount *</label>
                          <input type="number" min="0.01" max={selectedDebt.balance} step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} required placeholder={`Total remaining: ${money(selectedDebt.balance)}`}/>

                          <label>Payment Method</label>
                          <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                            <option value="Cash">Cash</option>
                            <option value="Mobile Money">Mobile Money</option>
                            <option value="Bank">Bank</option>
                            <option value="Other">Other</option>
                          </select>

                          <label>Note (Optional)</label>
                          <input value={paymentNote} onChange={e => setPaymentNote(e.target.value)} placeholder="Payment note"/>

                          <button className="primary" type="submit" disabled={paymentSaving}>
                            <Save size={16}/>{paymentSaving ? "Saving payment..." : "Save Customer Payment"}
                          </button>
                        </form>
                      )}

                      <div className="companies-list">
                        <h3><History size={17}/> All Payment History</h3>
                        {paymentsLoading ? <p className="muted">Loading payment history...</p> :
                          debtPayments.length === 0 ? <p className="muted">No payments recorded yet.</p> :
                          debtPayments.map(payment => (
                            <article className="profile-line" key={payment.id}>
                              <div className="profile-icon"><Wallet/></div>
                              <div style={{flex:1}}>
                                <b>{money(payment.amount)}</b>
                                <small>{payment.payment_method || "Cash"} · {new Date(payment.created_at).toLocaleString()}</small>
                                <small>{payment.note || "No note"}</small>
                              </div>
                            </article>
                          ))}
                      </div>
                    </div>
                  )}

                  <div className="companies-list">
                    <div className="panel-head">
                      <h3>Customer Debts ({filteredDebts.length})</h3>
                    </div>

                    {debtsLoading ? <p className="muted">Loading debts...</p> :
                      filteredDebts.length === 0 ? <p className="muted">No debt records found. New credit sales will appear here.</p> :
                      filteredDebts.map(group => {
                        const customer = customers.find(c => c.id === group.customer_id);
                        return (
                          <article className="profile-line" key={group.id}>
                            <div className="profile-icon"><HandCoins/></div>
                            <div style={{flex:1,minWidth:0}}>
                              <b>{customer?.name || "Unknown Customer"}</b>
                              <small>{customer?.phone || "No phone number"}</small>
                              <small>{group.debts.length} debt transaction(s)</small>
                              <small>Original total: {money(group.original_amount)}</small>
                              <small>Paid total: {money(group.paid_amount)}</small>
                              <small>Remaining total: {money(group.balance)}</small>
                            </div>
                            <div style={{textAlign:"right"}}>
                              <b>{money(group.balance)}</b>
                              <small>{Number(group.balance) <= 0 ? "Paid" : "Outstanding"}</small>
                              <button className="outline" style={{marginTop:8}} onClick={() => openDebt(group)}>
                                <Eye size={15}/> View / Pay
                              </button>
                            </div>
                          </article>
                        );
                      })}
                  </div>
                </>
              )}
            </section>
          ) : page === "Invoices" ? (
            <section className="panel">
              <div className="panel-head">
                <div><h3>Invoice History</h3><p className="muted">Every completed sale automatically appears here as an invoice.</p></div>
                <button className="outline" onClick={loadSalesPage} disabled={salesLoading}><RefreshCw size={15}/> Refresh</button>
              </div>

              {profile?.role !== "company_admin" ? (
                <div className="error">Invoices are available from a company administrator account.</div>
              ) : (
                <>
                  {salesError && <div className="error">{salesError}</div>}

                  <div className="stats-grid">
                    <article className="stat-card">
                      <div className="stat-top"><span>Total Invoices</span><FileText size={19}/></div>
                      <strong>{sales.length}</strong><small>All recorded sales</small>
                    </article>
                    <article className="stat-card">
                      <div className="stat-top"><span>Paid</span><ShieldCheck size={19}/></div>
                      <strong>{sales.filter(s => invoiceStatus(s) === "Paid").length}</strong><small>Fully paid invoices</small>
                    </article>
                    <article className="stat-card">
                      <div className="stat-top"><span>Unpaid / Partial</span><Wallet size={19}/></div>
                      <strong>{sales.filter(s => invoiceStatus(s) !== "Paid").length}</strong><small>Invoices with balances</small>
                    </article>
                  </div>

                  <input value={invoiceSearch} onChange={e => setInvoiceSearch(e.target.value)} placeholder="Search invoice number, customer or payment status..."/>

                  {selectedInvoice && (
                    <div className="company-form">
                      <div className="panel-head">
                        <div><h3>Invoice Details</h3><p className="muted">{selectedInvoice.receipt_number || "Invoice"}</p></div>
                        <button className="outline" onClick={() => setSelectedInvoice(null)}><X size={16}/> Close</button>
                      </div>

                      <div className="profile-line">
                        <div><small>Invoice Number</small><h3>{selectedInvoice.receipt_number || "—"}</h3></div>
                        <div><small>Payment Status</small><h3>{invoiceStatus(selectedInvoice)}</h3></div>
                      </div>
                      <div className="profile-line">
                        <div><small>Customer</small><h3>{customerName(selectedInvoice)}</h3></div>
                        <div><small>Date</small><h3>{new Date(selectedInvoice.created_at).toLocaleDateString()}</h3></div>
                      </div>
                      <div className="profile-line" style={{flexWrap:"wrap",gap:15}}>
                        <div style={{flex:"1 1 120px"}}><small>Total</small><h3>{money(selectedInvoice.total_amount)}</h3></div>
                        <div style={{flex:"1 1 120px"}}><small>Paid</small><h3>{money(selectedInvoice.paid_amount)}</h3></div>
                        <div style={{flex:"1 1 120px"}}><small>Remaining</small><h3>{money(selectedInvoice.balance)}</h3></div>
                      </div>
                      <button className="primary" onClick={() => printInvoice(selectedInvoice)}><Printer size={17}/> Print / Save PDF</button>
                    </div>
                  )}

                  <div className="companies-list">
                    <div className="panel-head"><h3>All Invoices ({filteredInvoices.length})</h3></div>
                    {salesLoading ? <p className="muted">Loading invoices...</p> :
                      filteredInvoices.length === 0 ? <p className="muted">No invoices found. Completed sales will appear here automatically.</p> :
                      filteredInvoices.map(sale => (
                        <article className="profile-line" key={sale.id}>
                          <div className="profile-icon"><FileText/></div>
                          <div style={{flex:1,minWidth:0}}>
                            <b>{sale.receipt_number || "Invoice"}</b>
                            <small>{customerName(sale)}</small>
                            <small>{new Date(sale.created_at).toLocaleString()}</small>
                            <small>Paid: {money(sale.paid_amount)} · Remaining: {money(sale.balance)}</small>
                          </div>
                          <div style={{textAlign:"right"}}>
                            <b>{money(sale.total_amount)}</b>
                            <small>{invoiceStatus(sale)}</small>
                            <button className="outline" style={{marginTop:8}} onClick={() => setSelectedInvoice(sale)}><Eye size={15}/> View</button>
                          </div>
                        </article>
                      ))}
                  </div>
                </>
              )}
            </section>
          ) : (
            <section className="panel empty-panel">
              <div className="empty-icon"><Settings size={26}/></div>
              <h3>{page} module</h3>
              <p className="muted">This module will be connected in the next development stage.</p>
              <button className="primary" onClick={() => setPage("Dashboard")}>Back to dashboard</button>
            </section>
          )}

          <footer>
            © {new Date().getFullYear()} DALXE CREATIVE
            <span> · </span> Business Management Platform
          </footer>
        </div>
      </main>
    </div>
  );
}
