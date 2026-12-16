import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Building2, Users, Package, ShoppingCart, HandCoins,
  Truck, FileText, BarChart3, Settings, LogOut, Menu, X, Search,
  Bell, RefreshCw, ShieldCheck, Wallet, CircleDollarSign, Plus,
  Building, Pencil, Trash2, Save, Minus, Printer, Eye, History
} from "lucide-react";
import { supabase } from "./lib/Supabase.js";
import { applyDalxeLanguage } from "./dalxe-language.js";

const nav = [
  ["Dashboard", LayoutDashboard], ["Companies", Building2],
  ["Customers", Users], ["Inventory", Package], ["Sales", ShoppingCart],
  ["Debts", HandCoins], ["Suppliers", Truck], ["Purchases", ShoppingCart],
  ["Invoices", FileText], ["Reports", BarChart3], ["Settings", Settings]
];
const emptyProduct = { name:"", sku:"", description:"", cost_price:"", selling_price:"", stock_quantity:"", low_stock_alert:"5" };
const emptyCustomer = { name:"", phone:"", address:"" };
const emptySupplier = { name:"", phone:"", address:"" };
const methods = ["Cash", "Mobile Money", "Bank", "Other"];
const money = v => Number(v || 0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
const dateText = v => v ? new Date(v).toLocaleString() : "—";

export default function App() {
  const [session,setSession] = useState(null), [checking,setChecking] = useState(true);
  const [email,setEmail] = useState(""), [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false), [error,setError] = useState("");
  const [page,setPage] = useState("Dashboard"), [mobileOpen,setMobileOpen] = useState(false);
  const [searchOpen,setSearchOpen] = useState(false), [notificationOpen,setNotificationOpen] = useState(false), [globalSearch,setGlobalSearch] = useState("");
  const [profile,setProfile] = useState(null), [profileError,setProfileError] = useState("");
  const [companies,setCompanies] = useState([]), [companyForm,setCompanyForm] = useState({name:"",email:"",phone:"",password:"",address:"",baseCurrent:""});
  const [showCompanyForm,setShowCompanyForm] = useState(false), [companyError,setCompanyError] = useState(""), [companyMessage,setCompanyMessage] = useState("");
  const [products,setProducts] = useState([]), [productForm,setProductForm] = useState(emptyProduct), [editingProduct,setEditingProduct] = useState(null);
  const [showProductForm,setShowProductForm] = useState(false), [productError,setProductError] = useState(""), [productMessage,setProductMessage] = useState("");
  const [customers,setCustomers] = useState([]), [customerForm,setCustomerForm] = useState(emptyCustomer), [editingCustomer,setEditingCustomer] = useState(null);
  const [showCustomerForm,setShowCustomerForm] = useState(false), [customerError,setCustomerError] = useState(""), [customerMessage,setCustomerMessage] = useState("");
  const [suppliers,setSuppliers] = useState([]), [supplierForm,setSupplierForm] = useState(emptySupplier), [editingSupplier,setEditingSupplier] = useState(null);
  const [showSupplierForm,setShowSupplierForm] = useState(false), [supplierError,setSupplierError] = useState(""), [supplierMessage,setSupplierMessage] = useState("");
  const [sales,setSales] = useState([]), [saleItemHistory,setSaleItemHistory] = useState([]), [salesError,setSalesError] = useState(""), [salesMessage,setSalesMessage] = useState("");
  const [saleCustomer,setSaleCustomer] = useState(""), [salePayment,setSalePayment] = useState("Cash"), [salePaid,setSalePaid] = useState("");
  const [saleItems,setSaleItems] = useState([]), [saleSearch,setSaleSearch] = useState(""), [lastReceipt,setLastReceipt] = useState(null);
  const [showSaleForm,setShowSaleForm] = useState(false);
  const [debts,setDebts] = useState([]), [selectedDebt,setSelectedDebt] = useState(null), [debtPayments,setDebtPayments] = useState([]);
  const [paymentAmount,setPaymentAmount] = useState(""), [paymentMethod,setPaymentMethod] = useState("Cash"), [paymentNote,setPaymentNote] = useState("");
  const [debtsError,setDebtsError] = useState(""), [debtsMessage,setDebtsMessage] = useState("");
  const [selectedInvoice,setSelectedInvoice] = useState(null), [invoiceSearch,setInvoiceSearch] = useState("");
  const [purchases,setPurchases] = useState([]), [purchaseItems,setPurchaseItems] = useState([]);
  const [purchaseSupplier,setPurchaseSupplier] = useState(""), [purchasePaid,setPurchasePaid] = useState("");
  const [purchaseMethod,setPurchaseMethod] = useState("Cash"), [purchaseNote,setPurchaseNote] = useState("");
  const [purchaseCart,setPurchaseCart] = useState([]), [purchaseSearch,setPurchaseSearch] = useState("");
  const [showPurchaseForm,setShowPurchaseForm] = useState(false);
  const [purchaseError,setPurchaseError] = useState(""), [purchaseMessage,setPurchaseMessage] = useState("");
  const [supplierPaymentSupplier,setSupplierPaymentSupplier] = useState(""), [supplierPaymentAmount,setSupplierPaymentAmount] = useState("");
  const [supplierPaymentMethod,setSupplierPaymentMethod] = useState("Cash"), [supplierPaymentNote,setSupplierPaymentNote] = useState("");
  const [reportRange,setReportRange] = useState("month"), [reportStart,setReportStart] = useState(""), [reportEnd,setReportEnd] = useState("");
  const [stats,setStats] = useState({companies:"—",customers:"—",products:"—",sales:"—"});
  const [language,setLanguage] = useState(()=>localStorage.getItem("dalxe-language") || "en");

  useEffect(() => applyDalxeLanguage(language), [language]);
  const [settingsForm,setSettingsForm] = useState({name:"",email:"",phone:"",address:"",currency:"USD"});
  const [settingsLoading,setSettingsLoading] = useState(false);
  const [settingsSaving,setSettingsSaving] = useState(false);
  const [showCompanyEdit,setShowCompanyEdit] = useState(false);
  const [showPasswordForm,setShowPasswordForm] = useState(false);
  const [settingsError,setSettingsError] = useState("");
  const [settingsMessage,setSettingsMessage] = useState("");
  const [newPassword,setNewPassword] = useState("");
  const [confirmPassword,setConfirmPassword] = useState("");

  const isAdmin = profile?.role === "company_admin";
  const isSuper = profile?.role === "super_admin";
  const companyId = profile?.company_id;

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({data,error:e}) => {
      if (!alive) return;
      if (e) setError(e.message);
      setSession(data.session); setChecking(false);
    });
    const {data:listener} = supabase.auth.onAuthStateChange((_event,next) => {
      setSession(next);
      if (!next) {
        setProfile(null); setCompanies([]); setProducts([]); setCustomers([]);
        setSuppliers([]); setSales([]); setDebts([]); setPurchases([]);
      }
    });
    return () => { alive=false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => { if (session?.user) loadDashboard(); }, [session]);
  useEffect(() => {
    if (page === "Settings" && isAdmin && companyId) loadSettings();
  }, [page, profile]);
  useEffect(() => {
    if (isSuper && page === "Companies") loadCompanies();
    if ((isSuper && !["Dashboard", "Companies"].includes(page)) || (isAdmin && page === "Companies")) {
      setPage("Dashboard");
    }
  }, [page, isSuper, isAdmin]);
  useEffect(() => {
    if (!companyId || !isAdmin) return;
    if (page==="Inventory") loadProducts();
    if (page==="Customers") loadCustomers();
    if (page==="Suppliers") loadSuppliers();
    if (["Sales","Invoices","Debts","Purchases","Reports"].includes(page)) loadBusinessData();
    if (page==="Debts") loadDebts();
    if (page==="Purchases" || page==="Reports") loadPurchases();
  }, [page,profile]);

  async function loadDashboard() {
    if (!session?.user) return;
    setProfileError("");
    const {data:p,error:e} = await supabase.from("profiles").select("full_name,role,company_id,username").eq("id",session.user.id).maybeSingle();
    if (e) { setProfile(null); setProfileError(e.message); return; }
    setProfile(p || null);
    if (p?.role === "super_admin") {
      const {count, error: countError} = await supabase
        .from("companies").select("id", {count:"exact", head:true});
      setStats({companies:countError ? "—" : (count ?? 0).toLocaleString(), customers:"—", products:"—", sales:"—"});
      return;
    }
    if (p?.role === "company_admin" && p.company_id) {
      const tables=["biz_customers","biz_products","biz_sales"];
      const vals=await Promise.all(tables.map(async t=>{
        const {count,error:err}=await supabase.from(t).select("id",{count:"exact",head:true}).eq("company_id",p.company_id);
        return err ? "—" : (count ?? 0).toLocaleString();
      }));
      setStats({companies:"—",customers:vals[0],products:vals[1],sales:vals[2]});
      return;
    }
    setStats({companies:"—",customers:"—",products:"—",sales:"—"});
  }
  async function loadSettings() {
    if (!companyId) return;
    setSettingsLoading(true); setSettingsError(""); setSettingsMessage("");
    const {data,error:e}=await supabase.from("companies")
      .select("id,name,email,phone,adress,base_currency")
      .eq("id",companyId).maybeSingle();
    if (e) setSettingsError(e.message);
    else if (data) setSettingsForm({name:data.name||"",email:data.email||"",phone:data.phone||"",address:data.adress||"",currency:data.base_currency||"USD"});
    setSettingsLoading(false);
  }
  async function saveSettings(e) {
    e.preventDefault();
    if (!isAdmin || !companyId) return;
    if (!settingsForm.name.trim()) return setSettingsError("Company name is required.");
    setSettingsSaving(true); setSettingsError(""); setSettingsMessage("");
    const {error:e1}=await supabase.from("companies").update({
      name:settingsForm.name.trim(), phone:settingsForm.phone.trim()||null,
      adress:settingsForm.address.trim()||null, base_currency:settingsForm.currency
    }).eq("id",companyId);
    if (e1) setSettingsError(e1.message);
    else { setSettingsMessage("Company settings saved successfully."); setShowCompanyEdit(false); }
    setSettingsSaving(false);
  }
  async function changePassword(e) {
    e.preventDefault(); setSettingsError(""); setSettingsMessage("");
    if (newPassword.length < 8) return setSettingsError("Password must be at least 8 characters.");
    if (newPassword !== confirmPassword) return setSettingsError("Passwords do not match.");
    setSettingsSaving(true);
    const {error:e1}=await supabase.auth.updateUser({password:newPassword});
    if (e1) setSettingsError(e1.message);
    else { setSettingsMessage("Password changed successfully."); setNewPassword(""); setConfirmPassword(""); setShowPasswordForm(false); }
    setSettingsSaving(false);
  }
  function updateLanguage(value) {
    localStorage.setItem("dalxe-language", value);
    window.location.reload();
  }
  async function loadCompanies() {
    setCompanyError("");
    const {data,error:e}=await supabase.from("companies").select("id,name,email,phone,adress,base_currency").order("name");
    if(e) { setCompanies([]); setCompanyError(e.message); }
    else setCompanies(data||[]);
  }
  async function addCompany(e) {
    e.preventDefault();
    if(!isSuper) return setCompanyError("Only Super Admin can register companies.");
    if(!companyForm.name.trim()||!companyForm.email.trim()||!companyForm.password) return setCompanyError("Company name, Gmail and password are required.");
    if(companyForm.password.length<8) return setCompanyError("Password must be at least 8 characters.");
    setBusy(true); setCompanyError(""); setCompanyMessage("");
    try {
      const {data,error:e2}=await supabase.functions.invoke("register-company",{body:{
        name:companyForm.name.trim(),email:companyForm.email.trim().toLowerCase(),password:companyForm.password,
        phone:companyForm.phone.trim(),address:companyForm.address.trim(),base_currency:companyForm.baseCurrent.trim()
      }});
      if(e2) {
        let message=e2.message || "Company registration failed.";
        try {
          if(e2.context && typeof e2.context.clone === "function") {
            const responseBody=await e2.context.clone().json();
            message=responseBody.details || responseBody.error || message;
          }
        } catch {}
        throw new Error(message);
      }
      if(data?.error || !data?.success) throw new Error(data?.details || data?.error || "Company registration failed.");
      setCompanyMessage("Company registered successfully."); setCompanyForm({name:"",email:"",phone:"",password:"",address:"",baseCurrent:""}); setShowCompanyForm(false); await loadCompanies(); await loadDashboard();
    } catch(err){setCompanyError(err.message);} finally{setBusy(false);}
  }
  async function loadProducts() {
    const {data,error:e}=await supabase.from("biz_products").select("*").eq("company_id",companyId).order("created_at",{ascending:false});
    if(e) setProductError(e.message); else setProducts(data||[]);
  }
  async function saveProduct(e) {
    e.preventDefault();
    const cost=Number(productForm.cost_price),price=Number(productForm.selling_price),qty=Number(productForm.stock_quantity),low=Number(productForm.low_stock_alert);
    if(!productForm.name.trim()||productForm.cost_price===""||productForm.selling_price===""||productForm.stock_quantity===""||![cost,price,qty,low].every(Number.isFinite)||cost<0||price<0||!Number.isInteger(qty)||qty<0||!Number.isInteger(low)||low<0) return setProductError("Check product name, prices and quantities.");
    const row={company_id:companyId,name:productForm.name.trim(),sku:productForm.sku.trim()||null,description:productForm.description.trim()||null,cost_price:cost,selling_price:price,stock_quantity:qty,low_stock_alert:low};
    const result=editingProduct?await supabase.from("biz_products").update(row).eq("id",editingProduct.id).eq("company_id",companyId):await supabase.from("biz_products").insert(row);
    if(result.error) setProductError(result.error.message); else {setProductMessage(editingProduct?"Product updated.":"Product added.");setShowProductForm(false);setEditingProduct(null);setProductForm(emptyProduct);loadProducts();}
  }
  async function deleteProduct(p) {
    if(!window.confirm(`Delete "${p.name}"?`)) return;
    const {error:e}=await supabase.from("biz_products").delete().eq("id",p.id).eq("company_id",companyId);
    if(e) setProductError(e.message); else {setProductMessage("Product deleted.");loadProducts();}
  }
  async function loadCustomers() {
    const {data,error:e}=await supabase.from("biz_customers").select("*").eq("company_id",companyId).order("created_at",{ascending:false});
    if(e) setCustomerError(e.message); else setCustomers(data||[]);
  }
  async function saveCustomer(e) {
    e.preventDefault(); if(!customerForm.name.trim()) return setCustomerError("Customer name is required.");
    const row={company_id:companyId,name:customerForm.name.trim(),phone:customerForm.phone.trim()||null,address:customerForm.address.trim()||null};
    const r=editingCustomer?await supabase.from("biz_customers").update(row).eq("id",editingCustomer.id).eq("company_id",companyId):await supabase.from("biz_customers").insert(row);
    if(r.error) setCustomerError(r.error.message); else {setCustomerMessage(editingCustomer?"Customer updated.":"Customer added.");setShowCustomerForm(false);setEditingCustomer(null);setCustomerForm(emptyCustomer);loadCustomers();}
  }
  async function deleteCustomer(c) {
    if(!window.confirm(`Delete "${c.name}"?`)) return;
    const {error:e}=await supabase.from("biz_customers").delete().eq("id",c.id).eq("company_id",companyId);
    if(e) setCustomerError(e.message); else {setCustomerMessage("Customer deleted.");loadCustomers();}
  }
  async function loadSuppliers() {
    const {data,error:e}=await supabase.from("biz_suppliers").select("*").eq("company_id",companyId).order("created_at",{ascending:false});
    if(e) setSupplierError(e.message); else setSuppliers(data||[]);
  }
  async function saveSupplier(e) {
    e.preventDefault(); if(!supplierForm.name.trim()) return setSupplierError("Supplier name is required.");
    const row={company_id:companyId,name:supplierForm.name.trim(),phone:supplierForm.phone.trim()||null,address:supplierForm.address.trim()||null};
    const r=editingSupplier?await supabase.from("biz_suppliers").update(row).eq("id",editingSupplier.id).eq("company_id",companyId):await supabase.from("biz_suppliers").insert(row);
    if(r.error) setSupplierError(r.error.message); else {setSupplierMessage(editingSupplier?"Supplier updated.":"Supplier added.");setShowSupplierForm(false);setEditingSupplier(null);setSupplierForm(emptySupplier);loadSuppliers();}
  }
  async function deleteSupplier(s) {
    if(!window.confirm(`Delete "${s.name}"?`)) return;
    const {error:e}=await supabase.from("biz_suppliers").delete().eq("id",s.id).eq("company_id",companyId);
    if(e) setSupplierError(e.message); else {setSupplierMessage("Supplier deleted.");loadSuppliers();}
  }
  async function loadBusinessData() {
    if(!companyId) return;
    const [p,c,s,si]=await Promise.all([
      supabase.from("biz_products").select("*").eq("company_id",companyId).order("name"),
      supabase.from("biz_customers").select("*").eq("company_id",companyId).order("name"),
      supabase.from("biz_sales").select("*").eq("company_id",companyId).order("created_at",{ascending:false}),
      supabase.from("biz_sale_items").select("*").eq("company_id",companyId)
    ]);
    if(p.error) setSalesError(p.error.message); else setProducts(p.data||[]);
    if(c.error) setSalesError(c.error.message); else setCustomers(c.data||[]);
    if(s.error) setSalesError(s.error.message); else setSales(s.data||[]);
    if(si.error) setSalesError(si.error.message); else setSaleItemHistory(si.data||[]);
  }
  async function loadDebts() {
    const {data,error:e}=await supabase.from("biz_debts").select("*").eq("company_id",companyId).order("created_at",{ascending:true});
    if(e) setDebtsError(e.message); else setDebts(data||[]);
  }
  async function loadPurchases() {
    if(!companyId) return;
    const [p,i]=await Promise.all([
      supabase.from("biz_purchases").select("*").eq("company_id",companyId).order("created_at",{ascending:false}),
      supabase.from("biz_purchase_items").select("*").eq("company_id",companyId).order("created_at",{ascending:true})
    ]);
    if(p.error) setPurchaseError(p.error.message); else setPurchases(p.data||[]);
    if(i.error) setPurchaseError(i.error.message); else setPurchaseItems(i.data||[]);
  }
  const saleTotal=saleItems.reduce((n,x)=>n+Number(x.unit_price||0)*Number(x.quantity||0),0);
  const purchaseTotal=purchaseCart.reduce((n,x)=>n+Number(x.unit_cost||0)*Number(x.quantity||0),0);
  function addSaleProduct(p) {
    if(Number(p.stock_quantity)<=0) return setSalesError(`${p.name} is out of stock.`);
    setSaleItems(old=>{const found=old.find(x=>x.product_id===p.id);if(found){if(found.quantity>=Number(p.stock_quantity)){setSalesError(`Only ${p.stock_quantity} units of ${p.name} are available.`);return old;}return old.map(x=>x.product_id===p.id?{...x,quantity:x.quantity+1}:x);}return [...old,{product_id:p.id,quantity:1,unit_price:Number(p.selling_price||0)}];});
  }
  async function saveSale(e) {
    e.preventDefault();
    if(!saleItems.length) return setSalesError("Add at least one product.");
    const paid=Number(salePaid);
    if(salePaid===""||!Number.isFinite(paid)||paid<0||paid>saleTotal) return setSalesError("Enter a valid payment amount.");
    if(paid<saleTotal&&!saleCustomer) return setSalesError("Select a customer for a credit sale.");
    for(const item of saleItems){const p=products.find(x=>x.id===item.product_id);if(!p||item.quantity>Number(p.stock_quantity)) return setSalesError(`Stock is not enough for ${p?.name||"a product"}.`);}
    setBusy(true);setSalesError("");setSalesMessage("");setLastReceipt(null);
    try{
      const {data,error:e2}=await supabase.rpc("create_biz_sale",{p_customer_id:saleCustomer||null,p_paid_amount:paid,p_payment_method:salePayment,p_items:saleItems.map(x=>({product_id:x.product_id,quantity:x.quantity,unit_price:Number(x.unit_price)}))});
      if(e2) throw e2;if(!data?.success) throw new Error("Sale could not be completed.");
      setLastReceipt(data);setSalesMessage("Sale completed successfully. Invoice created.");setSaleItems([]);setSaleCustomer("");setSalePaid("");setSalePayment("Cash");setShowSaleForm(false);
      await Promise.all([loadBusinessData(),loadDebts(),loadDashboard()]);
    }catch(err){setSalesError(err.message||"Could not complete sale.");}finally{setBusy(false);}
  }
  function makeDebtGroups() {
    const map=new Map();
    debts.forEach(d=>{const k=d.customer_id||`unknown-${d.id}`;if(!map.has(k))map.set(k,{id:k,customer_id:d.customer_id,debts:[],original_amount:0,paid_amount:0,balance:0});const g=map.get(k);g.debts.push(d);g.original_amount+=Number(d.original_amount||0);g.paid_amount+=Number(d.paid_amount||0);g.balance+=Number(d.balance||0);});
    return [...map.values()];
  }
  async function openDebt(g) {
    setSelectedDebt(g);setPaymentAmount("");setDebtPayments([]);
    const ids=g.debts.map(x=>x.id);if(!ids.length)return;
    const {data,error:e}=await supabase.from("biz_debt_payments").select("*").eq("company_id",companyId).in("debt_id",ids).order("created_at",{ascending:false});
    if(e)setDebtsError(e.message);else setDebtPayments(data||[]);
  }
  async function saveDebtPayment(e) {
    e.preventDefault();const amount=Number(paymentAmount);
    if(!selectedDebt||!Number.isFinite(amount)||amount<=0||amount>selectedDebt.balance)return setDebtsError("Enter a valid amount within the remaining debt.");
    const rows=[...selectedDebt.debts].filter(d=>Number(d.balance)>0).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
    if(rows.some(d=>!d.sale_id))return setDebtsError("A debt record is not linked to a sale. No payment was made.");
    setBusy(true);setDebtsError("");
    try{
      let left=amount;
      for(const d of rows){if(left<=0)break;const part=Math.min(left,Number(d.balance));const {data,error:e2}=await supabase.rpc("record_biz_debt_payment",{p_sale_id:d.sale_id,p_amount:part,p_payment_method:paymentMethod,p_note:paymentNote.trim()||null});if(e2)throw e2;if(!data?.success)throw new Error("Payment could not be saved.");left-=part;}
      if(left>0.001)throw new Error("Payment was not fully allocated.");
      setDebtsMessage("Customer payment saved.");setPaymentAmount("");setPaymentNote("");
      await loadDebts();await loadBusinessData();await loadDashboard();
    }catch(err){setDebtsError(err.message);}finally{setBusy(false);}
  }
  function addPurchaseProduct(p) {
    setPurchaseCart(old=>{const f=old.find(x=>x.product_id===p.id);if(f)return old.map(x=>x.product_id===p.id?{...x,quantity:x.quantity+1}:x);return [...old,{product_id:p.id,product_name:p.name,quantity:1,unit_cost:Number(p.cost_price||0)}];});
  }
  async function savePurchase(e) {
    e.preventDefault();
    if(!purchaseSupplier)return setPurchaseError("Select a supplier.");
    if(!purchaseCart.length)return setPurchaseError("Add at least one product.");
    const paid=Number(purchasePaid||0);
    if(!Number.isFinite(paid)||paid<0||paid>purchaseTotal)return setPurchaseError("Paid amount must be between zero and purchase total.");
    if(purchaseCart.some(x=>!Number.isInteger(Number(x.quantity))||Number(x.quantity)<=0||!Number.isFinite(Number(x.unit_cost))||Number(x.unit_cost)<0))return setPurchaseError("Check item quantities and costs.");
    setBusy(true);setPurchaseError("");setPurchaseMessage("");
    try{
      const {data,error:e2}=await supabase.rpc("create_biz_purchase",{p_supplier_id:purchaseSupplier,p_paid_amount:paid,p_payment_method:purchaseMethod,p_note:purchaseNote.trim()||null,p_items:purchaseCart.map(x=>({product_id:x.product_id,quantity:Number(x.quantity),unit_cost:Number(x.unit_cost)}))});
      if(e2)throw e2;if(!data?.success)throw new Error("Purchase could not be saved.");
      setPurchaseMessage(`Purchase saved. Total: ${money(data.total)} · Paid: ${money(data.paid)} · Supplier debt: ${money(data.balance)}`);
      setPurchaseCart([]);setPurchasePaid("");setPurchaseNote("");setPurchaseSupplier("");setShowPurchaseForm(false);
      await Promise.all([loadPurchases(),loadProducts(),loadSuppliers(),loadDashboard()]);
    }catch(err){setPurchaseError(err.message||"Could not save purchase.");}finally{setBusy(false);}
  }
  async function saveSupplierPayment(e) {
    e.preventDefault();const amount=Number(supplierPaymentAmount);
    if(!supplierPaymentSupplier||!Number.isFinite(amount)||amount<=0)return setPurchaseError("Select a supplier and enter a valid payment.");
    setBusy(true);setPurchaseError("");
    try{
      const {data,error:e2}=await supabase.rpc("record_biz_supplier_payment",{p_supplier_id:supplierPaymentSupplier,p_amount:amount,p_payment_method:supplierPaymentMethod,p_note:supplierPaymentNote.trim()||null});
      if(e2)throw e2;if(!data?.success)throw new Error("Supplier payment could not be saved.");
      setPurchaseMessage("Supplier payment saved.");setSupplierPaymentAmount("");setSupplierPaymentNote("");
      await Promise.all([loadPurchases(),loadSuppliers(),loadDashboard()]);
    }catch(err){setPurchaseError(err.message);}finally{setBusy(false);}
  }
  const supplierSummary=useMemo(()=>suppliers.map(s=>{const rows=purchases.filter(p=>p.supplier_id===s.id);return {...s,total:rows.reduce((n,p)=>n+Number(p.total_amount||0),0),paid:rows.reduce((n,p)=>n+Number(p.paid_amount||0),0),balance:rows.reduce((n,p)=>n+Number(p.balance||0),0),rows};}),[suppliers,purchases]);
  const globalSearchResults = useMemo(() => {
    const q=globalSearch.trim().toLowerCase(); if(!q) return [];
    const rows=[
      ...companies.map(x=>({type:"Company",name:x.name,detail:x.email||x.phone||"",page:"Companies"})),
      ...products.map(x=>({type:"Product",name:x.name,detail:`SKU ${x.sku||"—"} · Stock ${x.stock_quantity}`,page:"Inventory"})),
      ...customers.map(x=>({type:"Customer",name:x.name,detail:x.phone||x.address||"",page:"Customers"})),
      ...suppliers.map(x=>({type:"Supplier",name:x.name,detail:x.phone||x.address||"",page:"Suppliers"})),
      ...sales.map(x=>({type:"Sale / Invoice",name:x.receipt_number||"Sale",detail:`${money(x.total_amount)} · ${dateText(x.created_at)}`,page:"Sales"})),
      ...purchases.map(x=>({type:"Purchase",name:suppliers.find(z=>z.id===x.supplier_id)?.name||"Purchase",detail:`${money(x.total_amount)} · ${dateText(x.created_at)}`,page:"Purchases"}))
    ];
    return rows.filter(x=>`${x.name} ${x.detail} ${x.type}`.toLowerCase().includes(q)).slice(0,30);
  },[globalSearch,companies,products,customers,suppliers,sales,purchases]);
  const notifications = [
    ...products.filter(p=>Number(p.stock_quantity)<=Number(p.low_stock_alert??5)).map(p=>({key:`stock-${p.id}`,title:`Low stock: ${p.name}`,detail:`Only ${p.stock_quantity} left`,page:"Inventory"})),
    ...debts.filter(d=>Number(d.balance)>0).slice(0,8).map(d=>({key:`debt-${d.id}`,title:"Customer debt outstanding",detail:`Remaining ${money(d.balance)}`,page:"Debts"})),
    ...supplierSummary.filter(x=>x.balance>0).map(x=>({key:`supplier-${x.id}`,title:`Supplier balance: ${x.name}`,detail:`Debt ${money(x.balance)}`,page:"Purchases"}))
  ];
  function openGlobalSearch(){setSearchOpen(true);setNotificationOpen(false);if(isSuper)loadCompanies();if(isAdmin){loadBusinessData();loadSuppliers();loadDebts();loadPurchases();}}
  function openNotifications(){setNotificationOpen(v=>!v);setSearchOpen(false);if(isAdmin){loadBusinessData();loadSuppliers();loadDebts();loadPurchases();}if(isSuper)loadCompanies();}
  function openSearchResult(result){setPage(result.page);setSearchOpen(false);setNotificationOpen(false);setGlobalSearch("");setSelectedInvoice(null);setSelectedDebt(null);}

  const filteredReportSales=useMemo(()=>sales.filter(s=>{const d=new Date(s.created_at);const now=new Date();if(reportRange==="all")return true;if(reportRange==="custom"){if(reportStart&&d<new Date(reportStart))return false;if(reportEnd&&d>new Date(`${reportEnd}T23:59:59`))return false;return true;}return d.getFullYear()===now.getFullYear()&&(reportRange==="year"||d.getMonth()===now.getMonth());}),[sales,reportRange,reportStart,reportEnd]);
  const filteredReportPurchases=useMemo(()=>purchases.filter(p=>{const d=new Date(p.created_at);const now=new Date();if(reportRange==="all")return true;if(reportRange==="custom"){if(reportStart&&d<new Date(reportStart))return false;if(reportEnd&&d>new Date(`${reportEnd}T23:59:59`))return false;return true;}return d.getFullYear()===now.getFullYear()&&(reportRange==="year"||d.getMonth()===now.getMonth());}),[purchases,reportRange,reportStart,reportEnd]);
  const reportSalesTotal=filteredReportSales.reduce((n,s)=>n+Number(s.total_amount||0),0);
  const reportSalesPaid=filteredReportSales.reduce((n,s)=>n+Number(s.paid_amount||0),0);
  const reportSalesBalance=filteredReportSales.reduce((n,s)=>n+Number(s.balance||0),0);
  const reportPurchaseTotal=filteredReportPurchases.reduce((n,p)=>n+Number(p.total_amount||0),0);
  const reportPurchasePaid=filteredReportPurchases.reduce((n,p)=>n+Number(p.paid_amount||0),0);
  const reportPurchaseDebt=filteredReportPurchases.reduce((n,p)=>n+Number(p.balance||0),0);
  const reportSaleIds=new Set(filteredReportSales.map(s=>s.id));
  const reportCostRows=saleItemHistory.filter(i=>reportSaleIds.has(i.sale_id)&&i.unit_cost!==null&&i.unit_cost!==undefined);
  const reportKnownCost=reportCostRows.reduce((n,i)=>n+Number(i.quantity||0)*Number(i.unit_cost||0),0);
  const reportKnownRevenue=reportCostRows.reduce((n,i)=>n+Number(i.line_total||0),0);
  const reportKnownProfit=reportKnownRevenue-reportKnownCost;
  const reportMissingCostRows=saleItemHistory.filter(i=>reportSaleIds.has(i.sale_id)&&(i.unit_cost===null||i.unit_cost===undefined)).length;
  const customerName=s=>customers.find(c=>c.id===s.customer_id)?.name||"Walk-in / No Customer";
  const debtGroups=makeDebtGroups();
  const totalDebt=debts.reduce((n,d)=>n+Number(d.balance||0),0);
  const filteredProducts=products.filter(p=>`${p.name||""} ${p.sku||""}`.toLowerCase().includes((page==="Purchases"?purchaseSearch:saleSearch).toLowerCase()));
  function printInvoice(sale) {
    const w=window.open("","_blank");if(!w)return alert("Please allow pop-ups to print.");
    w.document.write(`<!doctype html><html><head><title>Invoice ${sale.receipt_number||""}</title><style>body{font-family:Arial;padding:30px;max-width:760px;margin:auto}table{width:100%;border-collapse:collapse}td{padding:12px;border-bottom:1px solid #ddd}.r{text-align:right}</style></head><body><h1>DALXE CREATIVE</h1><h2>INVOICE ${sale.receipt_number||""}</h2><p>Customer: ${customerName(sale)}</p><p>Date: ${dateText(sale.created_at)}</p><table><tr><td>Total</td><td class="r">${money(sale.total_amount)}</td></tr><tr><td>Paid</td><td class="r">${money(sale.paid_amount)}</td></tr><tr><td>Remaining</td><td class="r">${money(sale.balance)}</td></tr></table><p>Payment status: ${Number(sale.balance)<=0?"Paid":Number(sale.paid_amount)>0?"Partially Paid":"Unpaid"}</p><script>window.onload=()=>window.print()</script></body></html>`);w.document.close();
  }
  async function signIn(e){e.preventDefault();setBusy(true);setError("");const {error:e2}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(e2)setError(e2.message);setBusy(false);}
  async function signOut(){await supabase.auth.signOut();setProfile(null);}
  if(checking)return <div className="loading">DALXE CREATIVE <span>Loading...</span></div>;
  if(!session)return <main className="login-wrap"><section className="login-card"><div className="brand-mark">D</div><p className="eyebrow">BUSINESS MANAGEMENT PLATFORM</p><h1>Welcome to <span>DALXE</span></h1><p className="muted">Sign in to manage your business workspace.</p><form onSubmit={signIn}><label>Email address</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="Enter your Gmail"/><label>Password</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Enter your password"/>{error&&<div className="error">{error}</div>}<button className="primary full" disabled={busy}>{busy?"Signing in...":"Sign in"}</button></form><p className="login-foot"><ShieldCheck size={15}/> Secure access powered by Supabase</p></section></main>;

  const statsCards=isSuper
    ? [["Registered Companies",stats.companies,Building2]]
    : [["Customers",stats.customers,Users],["Products",stats.products,Package],["Sales",stats.sales,ShoppingCart]];
  const section=(title,desc,action,children)=><section className="panel"><div className="panel-head"><div><h3>{title}</h3><p className="muted">{desc}</p></div>{action}</div>{children}</section>;
  const msg=(m,e)=><>{m&&<div className="status">{m}</div>}{e&&<div className="error">{e}</div>}</>;
  const input=(label,value,onChange,props={})=><><label>{label}</label><input value={value} onChange={e=>onChange(e.target.value)} {...props}/></>;
  const actions=(onCancel,saving,label)=><div className="form-actions"><button className="primary" type="submit" disabled={saving}><Save size={16}/>{saving?"Saving...":label}</button><button type="button" className="outline" onClick={onCancel}>Cancel</button></div>;

  return <div className="app-shell">
    <style>{`
      .notification-dot{position:absolute;width:8px;height:8px;border-radius:50%;background:#ef4444;right:7px;top:6px;border:1px solid white}
      .icon-btn{position:relative}
      .global-panel-backdrop,.notification-backdrop{position:fixed;inset:0;z-index:1200;background:rgba(15,23,42,.28);display:flex;align-items:flex-start;justify-content:center;padding:82px 14px 20px}
      .global-panel,.notification-panel{width:min(620px,100%);max-height:min(78vh,680px);overflow:auto;background:#fff;color:#18243a;border:1px solid #e5eaf2;border-radius:16px;box-shadow:0 20px 60px rgba(15,23,42,.2);padding:18px}
      .notification-backdrop{justify-content:flex-end;padding-right:18px}
      .notification-panel{width:min(420px,100%)}
      .global-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
      .global-panel-head h3{display:flex;align-items:center;gap:9px;margin:0;font-size:17px}
      .global-panel input{width:100%;box-sizing:border-box;padding:13px 14px;border:1px solid #dbe2ee;border-radius:10px;font:inherit;outline:none;margin-bottom:10px}
      .global-panel input:focus{border-color:#3568ed;box-shadow:0 0 0 3px rgba(53,104,237,.12)}
      .global-results{max-height:55vh;overflow:auto}
      .global-result{width:100%;display:flex;align-items:center;justify-content:space-between;gap:14px;text-align:left;background:transparent;border:0;border-bottom:1px solid #edf0f5;padding:12px 4px;color:inherit;cursor:pointer;font:inherit}
      .global-result:hover{background:#f7f9fd}
      .global-result span:first-child{min-width:0;display:flex;flex-direction:column;gap:4px}
      .global-result small{color:#718096;overflow-wrap:anywhere}
      @media(max-width:600px){.global-panel-backdrop,.notification-backdrop{padding:70px 10px 12px}.notification-backdrop{justify-content:center}.global-panel,.notification-panel{border-radius:14px;padding:14px}}
    `}</style>
    {mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}
    <aside className={`sidebar ${mobileOpen?"open":""}`}><div className="brand"><div className="brand-mark small">D</div><div><b>DALXE</b><small>CREATIVE</small></div><button className="close-menu" onClick={()=>setMobileOpen(false)}><X/></button></div><div className="workspace-label">WORKSPACE</div><nav>{nav.filter(([n])=>isSuper ? ["Dashboard","Companies"].includes(n) : n!=="Companies").map(([n,I])=><button key={n} className={page===n?"nav-item active":"nav-item"} onClick={()=>{setPage(n);setMobileOpen(false);setSelectedInvoice(null);setSelectedDebt(null);}}><I size={18}/><span>{language === "so" ? ({Dashboard:"Guudmar",Companies:"Shirkadaha",Customers:"Macaamiisha",Inventory:"Kaydka",Sales:"Iibka",Debts:"Deymaha",Suppliers:"Alaab-qeybiyeyaasha",Purchases:"Iibsiyada",Invoices:"Biilasha",Reports:"Warbixinnada",Settings:"Dejimaha"}[n] || n) : n}</span></button>)}</nav><div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span>Protected workspace</span></div><button className="nav-item logout" onClick={signOut}><LogOut size={18}/> Sign out</button></div></aside>
    <main className="main"><header className="topbar"><button className="menu-button" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="crumb">DALXE CREATIVE <span>/</span> {page}</div><div className="top-actions"><button type="button" className="icon-btn" aria-label="Search all records" title="Search" onClick={openGlobalSearch}><Search size={18}/></button><button type="button" className="icon-btn" aria-label="Notifications" title="Notifications" onClick={openNotifications}><Bell size={18}/>{notifications.length>0&&<span className="notification-dot"/>}</button><div className="avatar">{(profile?.full_name||session.user.email||"D").charAt(0).toUpperCase()}</div></div></header>
    {searchOpen&&<div className="global-panel-backdrop" onClick={()=>setSearchOpen(false)}><section className="global-panel" onClick={e=>e.stopPropagation()}><div className="global-panel-head"><h3><Search size={18}/> Search DALXE</h3><button type="button" className="outline" onClick={()=>setSearchOpen(false)}><X size={16}/></button></div><input autoFocus value={globalSearch} onChange={e=>setGlobalSearch(e.target.value)} placeholder="Search companies, products, customers, invoices..." />{globalSearch.trim()?<div className="global-results">{globalSearchResults.length?globalSearchResults.map((r,i)=><button type="button" className="global-result" key={`${r.type}-${i}`} onClick={()=>openSearchResult(r)}><span><b>{r.name}</b><small>{r.type} · {r.detail}</small></span><span>›</span></button>):<p className="muted">No matching records found.</p>}</div>:<p className="muted">Type to search across the records available in your workspace.</p>}</section></div>}
    {notificationOpen&&<div className="notification-backdrop" onClick={()=>setNotificationOpen(false)}><section className="notification-panel" onClick={e=>e.stopPropagation()}><div className="global-panel-head"><h3><Bell size={18}/> Notifications</h3><button type="button" className="outline" onClick={()=>setNotificationOpen(false)}><X size={16}/></button></div>{notifications.length?notifications.map(n=><button type="button" className="global-result" key={n.key} onClick={()=>openSearchResult(n)}><span><b>{n.title}</b><small>{n.detail}</small></span><span>›</span></button>):<p className="muted">You are all caught up. No new alerts.</p>}<small className="muted">Alerts are based on current stock and outstanding balances.</small></section></div>}
    <div className="content"><div className="welcome-row"><div><p className="eyebrow">OVERVIEW</p><h1>{page==="Dashboard"?"Business dashboard":page}</h1><p className="muted">Manage your operations from one simple workspace.</p></div><button className="outline" onClick={()=>{loadDashboard();if(isAdmin){loadBusinessData();loadDebts();loadPurchases();}}}><RefreshCw size={16}/> Refresh</button></div>
    {page==="Dashboard"&&<><div className="welcome-banner"><div><p>{isSuper?"PLATFORM OWNER":"YOUR BUSINESS, ORGANIZED"}</p><h2>{isSuper?"Manage all registered companies.":"Everything in one place."}</h2><span>{isSuper?"Register companies and manage their platform access.":"Track customers, stock, purchases and sales with DALXE CREATIVE."}</span></div><div className="banner-icon"><CircleDollarSign size={48}/></div></div><div className="stats-grid">{statsCards.map(([n,v,I])=><article className="stat-card" key={n}><div className="stat-top"><span>{n}</span><div className="stat-icon"><I size={19}/></div></div><strong>{v}</strong><small>Records in workspace</small></article>)}</div><section className="panel"><h3>Welcome back</h3>{profileError&&<div className="error">{profileError}</div>}<div className="profile-line"><div className="profile-icon"><Wallet/></div><div><b>{profile?.full_name||session.user.email}</b><small>{profile?.role||"Account"}{companyId?" · Company workspace":" · Platform workspace"}</small></div></div></section></>}
    {page==="Companies"&&section("Company Management","Register business workspaces.",<button className="primary" onClick={()=>setShowCompanyForm(!showCompanyForm)}><Plus size={16}/> Add Company</button>,<>{msg(companyMessage,companyError)}{showCompanyForm&&<form className="company-form" onSubmit={addCompany}><h3>Register New Company</h3>{input("Company Name *",companyForm.name,v=>setCompanyForm({...companyForm,name:v}),{required:true})}{input("Company Gmail *",companyForm.email,v=>setCompanyForm({...companyForm,email:v}),{type:"email",required:true})}{input("Password *",companyForm.password,v=>setCompanyForm({...companyForm,password:v}),{type:"password",minLength:8,required:true})}{input("Phone",companyForm.phone,v=>setCompanyForm({...companyForm,phone:v}))}{input("Address",companyForm.address,v=>setCompanyForm({...companyForm,address:v}))}{input("Base Currency",companyForm.baseCurrent,v=>setCompanyForm({...companyForm,baseCurrent:v}))}{actions(()=>setShowCompanyForm(false),busy,"Register Company")}</form>}<button className="outline" onClick={loadCompanies}>Refresh</button>{companies.map(c=><article className="profile-line" key={c.id}><div className="profile-icon"><Building/></div><div><b>{c.name}</b><small>{c.email} · {c.phone}</small><small>{c.adress} · {c.base_currency}</small></div></article>)}</>)}
    {page==="Inventory"&&section("Inventory Management","Add, update and manage products and stock.",<button className="primary" onClick={()=>{setEditingProduct(null);setProductForm(emptyProduct);setShowProductForm(!showProductForm);}}><Plus size={16}/> Add Product</button>,<>{msg(productMessage,productError)}{showProductForm&&<form className="company-form" onSubmit={saveProduct}><h3>{editingProduct?"Edit Product":"Add Product"}</h3>{input("Product Name *",productForm.name,v=>setProductForm({...productForm,name:v}),{required:true})}{input("SKU",productForm.sku,v=>setProductForm({...productForm,sku:v}))}{input("Description",productForm.description,v=>setProductForm({...productForm,description:v}))}{input("Purchase Price *",productForm.cost_price,v=>setProductForm({...productForm,cost_price:v}),{type:"number",min:0,step:"0.01",required:true})}{input("Selling Price *",productForm.selling_price,v=>setProductForm({...productForm,selling_price:v}),{type:"number",min:0,step:"0.01",required:true})}{input("Quantity *",productForm.stock_quantity,v=>setProductForm({...productForm,stock_quantity:v}),{type:"number",min:0,step:1,required:true})}{input("Low Stock Alert",productForm.low_stock_alert,v=>setProductForm({...productForm,low_stock_alert:v}),{type:"number",min:0})}{actions(()=>setShowProductForm(false),busy,editingProduct?"Update Product":"Save Product")}</form>}<button className="outline" onClick={loadProducts}><RefreshCw size={15}/> Refresh</button>{products.map(p=><article className="profile-line" key={p.id}><div className="profile-icon"><Package/></div><div style={{flex:1}}><b>{p.name}</b><small>SKU: {p.sku||"—"} · Stock: {p.stock_quantity}</small><small>Cost: {money(p.cost_price)} · Selling: {money(p.selling_price)}</small></div><button className="outline" onClick={()=>{setEditingProduct(p);setProductForm({...p,cost_price:String(p.cost_price),selling_price:String(p.selling_price),stock_quantity:String(p.stock_quantity),low_stock_alert:String(p.low_stock_alert)});setShowProductForm(true);}}><Pencil size={15}/></button><button className="outline" onClick={()=>deleteProduct(p)}><Trash2 size={15}/></button></article>)}</>)}
    {page==="Customers"&&section("Customer Management","Manage customer details.",<button className="primary" onClick={()=>{setEditingCustomer(null);setCustomerForm(emptyCustomer);setShowCustomerForm(!showCustomerForm);}}><Plus size={16}/> Add Customer</button>,<>{msg(customerMessage,customerError)}{showCustomerForm&&<form className="company-form" onSubmit={saveCustomer}>{input("Customer Name *",customerForm.name,v=>setCustomerForm({...customerForm,name:v}),{required:true})}{input("Phone",customerForm.phone,v=>setCustomerForm({...customerForm,phone:v}))}{input("Address",customerForm.address,v=>setCustomerForm({...customerForm,address:v}))}{actions(()=>setShowCustomerForm(false),busy,editingCustomer?"Update Customer":"Save Customer")}</form>}{customers.map(c=><article className="profile-line" key={c.id}><div className="profile-icon"><Users/></div><div style={{flex:1}}><b>{c.name}</b><small>{c.phone||"No phone"} · {c.address||"No address"}</small></div><button className="outline" onClick={()=>{setEditingCustomer(c);setCustomerForm({name:c.name||"",phone:c.phone||"",address:c.address||""});setShowCustomerForm(true);}}><Pencil size={15}/></button><button className="outline" onClick={()=>deleteCustomer(c)}><Trash2 size={15}/></button></article>)}</>)}
    {page==="Suppliers"&&section("Supplier Management","Manage suppliers and contact details.",<button className="primary" onClick={()=>{setEditingSupplier(null);setSupplierForm(emptySupplier);setShowSupplierForm(!showSupplierForm);}}><Plus size={16}/> Add Supplier</button>,<>{msg(supplierMessage,supplierError)}{showSupplierForm&&<form className="company-form" onSubmit={saveSupplier}>{input("Supplier Name *",supplierForm.name,v=>setSupplierForm({...supplierForm,name:v}),{required:true})}{input("Phone",supplierForm.phone,v=>setSupplierForm({...supplierForm,phone:v}))}{input("Address",supplierForm.address,v=>setSupplierForm({...supplierForm,address:v}))}{actions(()=>setShowSupplierForm(false),busy,editingSupplier?"Update Supplier":"Save Supplier")}</form>}{suppliers.map(s=><article className="profile-line" key={s.id}><div className="profile-icon"><Truck/></div><div style={{flex:1}}><b>{s.name}</b><small>{s.phone||"No phone"} · {s.address||"No address"}</small></div><button className="outline" onClick={()=>{setEditingSupplier(s);setSupplierForm({name:s.name||"",phone:s.phone||"",address:s.address||""});setShowSupplierForm(true);}}><Pencil size={15}/></button><button className="outline" onClick={()=>deleteSupplier(s)}><Trash2 size={15}/></button></article>)}</>)}
    {page==="Sales"&&section("Sales & Checkout","Select products, receive payments and create customer debt.",<><button className="outline" onClick={loadBusinessData}><RefreshCw size={15}/> Refresh</button><button className="primary" onClick={()=>setShowSaleForm(true)}><Plus size={15}/> New Sale</button></>,<>{msg(salesMessage,salesError)}{lastReceipt&&<div className="status">Sale completed: {lastReceipt.receipt_number||"Receipt"} · Total {money(lastReceipt.total)} · Paid {money(lastReceipt.paid)} · Balance {money(lastReceipt.balance)}</div>}{showSaleForm&&<div><div className="company-form"><h3>Products</h3><input placeholder="Search product..." value={saleSearch} onChange={e=>setSaleSearch(e.target.value)}/>{saleSearch.trim() ? products.filter(p=>Number(p.stock_quantity)>0&&`${p.name} ${p.sku||""}`.toLowerCase().includes(saleSearch.toLowerCase())).map(p=><article className="profile-line" key={p.id}><div style={{flex:1}}><b>{p.name}</b><small>Stock {p.stock_quantity} · Price {money(p.selling_price)}</small></div><button className="primary" onClick={()=>addSaleProduct(p)}><Plus size={15}/> Add</button></article>) : <p className="muted">Search for a product to see results.</p>}</div><form className="company-form" onSubmit={saveSale}><h3>Sale Items</h3>{saleItems.map(x=>{const p=products.find(z=>z.id===x.product_id);return <article className="profile-line" key={x.product_id}><div style={{flex:1}}><b>{p?.name}</b><small>Unit price</small><input type="number" min="0" step="0.01" value={x.unit_price} onChange={e=>setSaleItems(old=>old.map(z=>z.product_id===x.product_id?{...z,unit_price:e.target.value}:z))}/></div><button type="button" className="outline" onClick={()=>setSaleItems(old=>old.map(z=>z.product_id===x.product_id?{...z,quantity:Math.max(1,z.quantity-1)}:z))}><Minus size={14}/></button><b>{x.quantity}</b><button type="button" className="outline" onClick={()=>setSaleItems(old=>old.map(z=>z.product_id===x.product_id?{...z,quantity:Math.min(Number(p?.stock_quantity||0),z.quantity+1)}:z))}><Plus size={14}/></button><button type="button" className="outline" onClick={()=>setSaleItems(old=>old.filter(z=>z.product_id!==x.product_id))}><Trash2 size={14}/></button></article>;})}<h3>Total: {money(saleTotal)}</h3><label>Customer</label><select value={saleCustomer} onChange={e=>setSaleCustomer(e.target.value)}><option value="">Walk-in / No Customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><label>Payment Method</label><select value={salePayment} onChange={e=>setSalePayment(e.target.value)}>{methods.map(m=><option key={m}>{m}</option>)}</select>{input("Amount Paid",salePaid,setSalePaid,{type:"number",min:0,max:saleTotal,step:"0.01",required:true})}<p>Remaining debt: <b>{money(Math.max(0,saleTotal-Number(salePaid||0)))}</b></p><button className="primary" disabled={busy||!saleItems.length}><ShoppingCart size={16}/> Complete Sale</button></form><button type="button" className="outline" onClick={()=>setShowSaleForm(false)}>Cancel</button></div>}<h3>Recent Sales</h3>{sales.slice(0,30).map(s=><article className="profile-line" key={s.id}><div style={{flex:1}}><b>{s.receipt_number||"Sale"}</b><small>{customerName(s)} · {dateText(s.created_at)}</small></div><b>{money(s.total_amount)}</b></article>)}</>)}
    {page==="Debts"&&section("Customer Debt Management","Customer debts are grouped by customer. Payments clear the oldest debt first.",null,<>{msg(debtsMessage,debtsError)}<div className="stats-grid"><article className="stat-card"><span>Total Remaining Debt</span><strong>{money(totalDebt)}</strong></article><article className="stat-card"><span>Customers with Debt</span><strong>{debtGroups.filter(g=>g.balance>0).length}</strong></article></div>{selectedDebt&&<div className="company-form"><button className="outline" onClick={()=>setSelectedDebt(null)}>Close</button><h3>{customers.find(c=>c.id===selectedDebt.customer_id)?.name||"Customer"} debt</h3><p>Original {money(selectedDebt.original_amount)} · Paid {money(selectedDebt.paid_amount)} · Remaining {money(selectedDebt.balance)}</p>{selectedDebt.debts.map(d=><article className="profile-line" key={d.id}><div><b>{money(d.original_amount)}</b><small>{dateText(d.created_at)} · Paid {money(d.paid_amount)} · Balance {money(d.balance)}</small></div></article>)}{selectedDebt.balance>0&&<form onSubmit={saveDebtPayment}><h3>Receive Payment</h3>{input("Amount",paymentAmount,setPaymentAmount,{type:"number",min:"0.01",max:selectedDebt.balance,step:"0.01",required:true})}<label>Method</label><select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}>{methods.map(m=><option key={m}>{m}</option>)}</select>{input("Note",paymentNote,setPaymentNote)}<button className="primary" disabled={busy}>Save Payment</button></form>}<h3>Payment history</h3>{debtPayments.map(p=><article className="profile-line" key={p.id}><b>{money(p.amount)}</b><small>{p.payment_method} · {dateText(p.created_at)} · {p.note}</small></article>)}</div>}{debtGroups.map(g=><article className="profile-line" key={g.id}><div style={{flex:1}}><b>{customers.find(c=>c.id===g.customer_id)?.name||"Unknown Customer"}</b><small>{g.debts.length} transactions · Original {money(g.original_amount)} · Paid {money(g.paid_amount)}</small></div><b>{money(g.balance)}</b><button className="outline" onClick={()=>openDebt(g)}><Eye size={15}/> View / Pay</button></article>)}</>)}
    {page==="Purchases"&&section("Purchases & Supplier Payments","Record stock purchases. Stock is increased automatically and unpaid amounts become supplier debt.",<><button className="outline" onClick={()=>{loadPurchases();loadProducts();loadSuppliers();}}><RefreshCw size={15}/> Refresh</button><button className="primary" onClick={()=>setShowPurchaseForm(true)}><Plus size={15}/> New Purchase</button></>,<>{msg(purchaseMessage,purchaseError)}{showPurchaseForm&&<form className="company-form" onSubmit={savePurchase}><h3>1. New Purchase</h3><label>Supplier *</label><select value={purchaseSupplier} onChange={e=>setPurchaseSupplier(e.target.value)} required><option value="">Select supplier</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><input placeholder="Search product..." value={purchaseSearch} onChange={e=>setPurchaseSearch(e.target.value)}/>{purchaseSearch.trim() ? products.filter(p=>`${p.name} ${p.sku||""}`.toLowerCase().includes(purchaseSearch.toLowerCase())).map(p=><article className="profile-line" key={p.id}><div style={{flex:1}}><b>{p.name}</b><small>Current stock {p.stock_quantity} · Current cost {money(p.cost_price)}</small></div><button type="button" className="outline" onClick={()=>addPurchaseProduct(p)}><Plus size={15}/> Add</button></article>) : <p className="muted">Search for a product to see results.</p>}<h3>2. Purchase Items</h3>{purchaseCart.map(x=><article className="profile-line" key={x.product_id}><div style={{flex:1}}><b>{x.product_name}</b><small>Quantity and unit cost</small><div style={{display:"flex",gap:8}}><input aria-label="Quantity" type="number" min="1" step="1" value={x.quantity} onChange={e=>setPurchaseCart(old=>old.map(z=>z.product_id===x.product_id?{...z,quantity:e.target.value}:z))}/><input aria-label="Unit cost" type="number" min="0" step="0.01" value={x.unit_cost} onChange={e=>setPurchaseCart(old=>old.map(z=>z.product_id===x.product_id?{...z,unit_cost:e.target.value}:z))}/></div></div><b>{money(Number(x.quantity)*Number(x.unit_cost))}</b><button type="button" className="outline" onClick={()=>setPurchaseCart(old=>old.filter(z=>z.product_id!==x.product_id))}><Trash2 size={15}/></button></article>)}<h3>Purchase Total: {money(purchaseTotal)}</h3><label>Amount Paid Now</label><input type="number" min="0" max={purchaseTotal} step="0.01" value={purchasePaid} onChange={e=>setPurchasePaid(e.target.value)} placeholder="0.00"/><label>Payment Method</label><select value={purchaseMethod} onChange={e=>setPurchaseMethod(e.target.value)}>{methods.map(m=><option key={m}>{m}</option>)}</select>{input("Note",purchaseNote,setPurchaseNote)}<p>Supplier debt: <b>{money(Math.max(0,purchaseTotal-Number(purchasePaid||0)))}</b></p><button className="primary" disabled={busy||!purchaseCart.length}><Save size={16}/> Save Purchase</button><button type="button" className="outline" onClick={()=>setShowPurchaseForm(false)}>Cancel</button></form>}<form className="company-form" onSubmit={saveSupplierPayment}><h3>Pay Existing Supplier Debt</h3><label>Supplier</label><select value={supplierPaymentSupplier} onChange={e=>setSupplierPaymentSupplier(e.target.value)} required><option value="">Select supplier</option>{supplierSummary.filter(s=>s.balance>0).map(s=><option key={s.id} value={s.id}>{s.name} — Debt {money(s.balance)}</option>)}</select>{input("Payment Amount",supplierPaymentAmount,setSupplierPaymentAmount,{type:"number",min:"0.01",step:"0.01",required:true})}<label>Payment Method</label><select value={supplierPaymentMethod} onChange={e=>setSupplierPaymentMethod(e.target.value)}>{methods.map(m=><option key={m}>{m}</option>)}</select>{input("Note",supplierPaymentNote,setSupplierPaymentNote)}<button className="primary" disabled={busy}>Save Supplier Payment</button></form><h3>Supplier Balances</h3>{supplierSummary.map(s=><article className="profile-line" key={s.id}><div style={{flex:1}}><b>{s.name}</b><small>Purchases {money(s.total)} · Paid {money(s.paid)}</small></div><b>Debt {money(s.balance)}</b></article>)}<h3>Purchase History</h3>{purchases.map(p=><article className="profile-line" key={p.id}><div style={{flex:1}}><b>{suppliers.find(s=>s.id===p.supplier_id)?.name||"Supplier"}</b><small>{dateText(p.created_at)} · Total {money(p.total_amount)} · Paid {money(p.paid_amount)}</small></div><b>Balance {money(p.balance)}</b></article>)}</>)}
    {page==="Invoices"&&section("Invoice History","Completed sales automatically appear here.",null,<>{sales.filter(s=>`${s.receipt_number||""} ${customerName(s)}`.toLowerCase().includes(invoiceSearch.toLowerCase())).map(s=><article className="profile-line" key={s.id}><div style={{flex:1}}><b>{s.receipt_number||"Invoice"}</b><small>{customerName(s)} · {dateText(s.created_at)}</small><small>Paid {money(s.paid_amount)} · Balance {money(s.balance)}</small></div><b>{money(s.total_amount)}</b><button className="outline" onClick={()=>setSelectedInvoice(s)}><Eye size={15}/></button><button className="outline" onClick={()=>printInvoice(s)}><Printer size={15}/></button></article>)}{selectedInvoice&&<div className="company-form"><h3>Invoice {selectedInvoice.receipt_number}</h3><p>{customerName(selectedInvoice)} · {dateText(selectedInvoice.created_at)}</p><p>Total {money(selectedInvoice.total_amount)} · Paid {money(selectedInvoice.paid_amount)} · Balance {money(selectedInvoice.balance)}</p><button className="primary" onClick={()=>printInvoice(selectedInvoice)}><Printer size={16}/> Print / Save PDF</button></div>}</>)}
    {page==="Reports"&&section("Business Reports","Review sales, collections, purchases, costs and outstanding balances. Amounts below are grouped by sale/purchase date.",null,<><div className="company-form"><label>Report Period</label><select value={reportRange} onChange={e=>setReportRange(e.target.value)}><option value="month">This Month</option><option value="year">This Year</option><option value="all">All Time</option><option value="custom">Custom Date Range</option></select>{reportRange==="custom"&&<div style={{display:"flex",gap:10,flexWrap:"wrap"}}><div style={{flex:1}}>{input("From",reportStart,setReportStart,{type:"date"})}</div><div style={{flex:1}}>{input("To",reportEnd,setReportEnd,{type:"date"})}</div></div>}<button className="outline" onClick={()=>window.print()}><Printer size={16}/> Print / Save Report PDF</button></div><div className="stats-grid"><article className="stat-card"><span>Sales Total</span><strong>{money(reportSalesTotal)}</strong><small>{filteredReportSales.length} sales</small></article><article className="stat-card"><span>Paid on Sales</span><strong>{money(reportSalesPaid)}</strong><small>Recorded against these sales</small></article><article className="stat-card"><span>Customer Balance</span><strong>{money(reportSalesBalance)}</strong><small>Remaining on these sales</small></article><article className="stat-card"><span>Purchases Total</span><strong>{money(reportPurchaseTotal)}</strong><small>{filteredReportPurchases.length} purchases</small></article><article className="stat-card"><span>Paid to Suppliers</span><strong>{money(reportPurchasePaid)}</strong></article><article className="stat-card"><span>Supplier Debt</span><strong>{money(reportPurchaseDebt)}</strong></article><article className="stat-card"><span>Known Gross Profit</span><strong>{money(reportKnownProfit)}</strong><small>Only items with saved unit cost</small></article></div><div className="company-form"><h3>Inventory Snapshot</h3><p>Total product types: <b>{products.length}</b></p><p>Units in stock: <b>{products.reduce((n,p)=>n+Number(p.stock_quantity||0),0).toLocaleString()}</b></p><p>Estimated inventory cost: <b>{money(products.reduce((n,p)=>n+Number(p.stock_quantity||0)*Number(p.cost_price||0),0))}</b></p><h3>Current Customer Debt</h3><b>{money(totalDebt)}</b><h3>Current Supplier Debt</h3><b>{money(supplierSummary.reduce((n,s)=>n+s.balance,0))}</b><p>Known cost of sold items: <b>{money(reportKnownCost)}</b></p><p>Revenue for items with saved cost: <b>{money(reportKnownRevenue)}</b></p><p>Gross profit on items with saved cost: <b>{money(reportKnownProfit)}</b></p><p className="muted">{reportMissingCostRows} sale item row(s) have no saved unit cost and are excluded from gross profit. Gross profit does not subtract rent, wages or other overheads.</p></div><h3>Sales in selected period</h3>{filteredReportSales.map(s=><article className="profile-line" key={s.id}><div style={{flex:1}}><b>{s.receipt_number||"Sale"}</b><small>{customerName(s)} · {dateText(s.created_at)}</small></div><b>{money(s.total_amount)}</b></article>)}<h3>Purchases in selected period</h3>{filteredReportPurchases.map(p=><article className="profile-line" key={p.id}><div style={{flex:1}}><b>{suppliers.find(s=>s.id===p.supplier_id)?.name||"Supplier"}</b><small>{dateText(p.created_at)}</small></div><b>{money(p.total_amount)}</b></article>)}</>)}
    {page==="Settings"&&<>
      <section className="panel">
        <div className="panel-head"><div><h3>Settings / Dejimaha</h3><p className="muted">Manage your company workspace preferences.</p></div><Settings size={22}/></div>
        {msg(settingsMessage,settingsError)}
        <div className="company-form">
          <h3>Language / Luuqadda</h3>
          <label>Choose display language / Dooro luuqadda</label>
          <select value={language} onChange={e=>updateLanguage(e.target.value)}>
            <option value="en">English</option><option value="so">Af-Soomaali</option>
          </select>
          <p className="muted">Your choice is saved on this device. Luuqadda aad doorato qalabkan ayay ku kaydsamaysaa.</p>
        </div>
        {isAdmin&&<section className="company-form">
          <div className="panel-head"><div><h3>Company Profile / Xogta Shirkadda</h3><p className="muted">Company information is read-only until you choose Edit.</p></div>
            {!showCompanyEdit&&<button type="button" className="outline" onClick={()=>setShowCompanyEdit(true)}><Pencil size={16}/> Edit</button>}
          </div>
          {settingsLoading?<p className="muted">Loading company settings...</p>:<>
            {!showCompanyEdit?<div className="settings-details">
              <article className="profile-line"><div style={{flex:1}}><small>Company Name / Magaca shirkadda</small><b>{settingsForm.name||"—"}</b></div></article>
              <article className="profile-line"><div style={{flex:1}}><small>Company Email / Email-ka</small><b>{settingsForm.email||"—"}</b></div></article>
              <article className="profile-line"><div style={{flex:1}}><small>Phone / Telefoon</small><b>{settingsForm.phone||"—"}</b></div></article>
              <article className="profile-line"><div style={{flex:1}}><small>Address / Cinwaan</small><b>{settingsForm.address||"—"}</b></div></article>
              <article className="profile-line"><div style={{flex:1}}><small>Base Currency / Lacagta</small><b>{settingsForm.currency||"USD"}</b></div></article>
            </div>:<form onSubmit={saveSettings}>
              {input("Company Name / Magaca shirkadda",settingsForm.name,v=>setSettingsForm({...settingsForm,name:v}),{required:true})}
              {input("Company Email / Email-ka",settingsForm.email,()=>{}, {type:"email",disabled:true})}
              {input("Phone / Telefoon",settingsForm.phone,v=>setSettingsForm({...settingsForm,phone:v}))}
              {input("Address / Cinwaan",settingsForm.address,v=>setSettingsForm({...settingsForm,address:v}))}
              <label>Base Currency / Lacagta</label>
              <select value={settingsForm.currency} onChange={e=>setSettingsForm({...settingsForm,currency:e.target.value})}>
                <option value="USD">USD — US Dollar</option><option value="SOS">SOS — Somali Shilling</option><option value="KES">KES — Kenyan Shilling</option><option value="EUR">EUR — Euro</option><option value="GBP">GBP — British Pound</option>
              </select>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <button className="primary" type="submit" disabled={settingsSaving}><Save size={16}/> {settingsSaving?"Saving...":"Save Changes"}</button>
                <button className="outline" type="button" onClick={()=>{setShowCompanyEdit(false);loadSettings();}}>Cancel</button>
              </div>
            </form>}
          </>}
        </section>}
        <section className="company-form">
          <div className="panel-head"><div><h3>Security / Amniga</h3><p className="muted">Change your account password.</p></div>
            {!showPasswordForm&&<button type="button" className="outline" onClick={()=>setShowPasswordForm(true)}><ShieldCheck size={16}/> Change Password</button>}
          </div>
          {showPasswordForm&&<form onSubmit={changePassword}>
            {input("New Password / Furaha cusub",newPassword,setNewPassword,{type:"password",minLength:8,required:true,autoComplete:"new-password"})}
            {input("Confirm New Password / Xaqiiji furaha cusub",confirmPassword,setConfirmPassword,{type:"password",minLength:8,required:true,autoComplete:"new-password"})}
            <p className="muted">Password-ku waa inuu ugu yaraan 8 xaraf ahaadaa, labada meeloodna waa inay isku mid noqdaan.</p>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              <button className="primary" type="submit" disabled={settingsSaving}><ShieldCheck size={16}/> {settingsSaving?"Updating...":"Update Password"}</button>
              <button className="outline" type="button" onClick={()=>{setShowPasswordForm(false);setNewPassword("");setConfirmPassword("");setSettingsError("");}}>Cancel</button>
            </div>
          </form>}
        </section>
        <div className="company-form"><h3>User Management / Maamulka Shaqaalaha</h3><p className="muted">Employee accounts and individual permissions need a dedicated staff table and secure account-creation workflow. This section will be connected after that database setup; no existing users or permissions are changed here.</p></div>
      </section>
    </>}
    <footer>© {new Date().getFullYear()} DALXE CREATIVE <span> · </span> Business Management Platform</footer></div></main></div>;
}
