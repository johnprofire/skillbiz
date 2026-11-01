import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import CreditLedger from './CreditLedger'

export default function BusinessManager({ user }) {
  const [tab, setTab] = useState('Overview')
  const [sales, setSales] = useState([])
  const [expenses, setExpenses] = useState([])
  const [products, setProducts] = useState([])
  const [editingProduct, setEditingProduct] = useState(null)
  const [selectedStockProduct, setSelectedStockProduct] = useState(null)
  const [stockMovements, setStockMovements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saleType, setSaleType] = useState('service')
  const [selectedSaleProductId, setSelectedSaleProductId] = useState('')
  const [unitPrice, setUnitPrice] = useState('')

  async function loadData() {
    if (!user?.id) return

    setLoading(true)
    setError('')

    const [salesResult, expensesResult, productsResult, movementsResult] =
      await Promise.all([
        supabase.from('skillbiz_sales')
          .select('*').eq('user_id', user.id)
          .order('sale_date', { ascending: false }),
        supabase.from('skillbiz_expenses')
          .select('*').eq('user_id', user.id)
          .order('expense_date', { ascending: false }),
        supabase.from('skillbiz_products')
          .select('*').eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase.from('skillbiz_stock_movements')
          .select('*').eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ])

    const failed = [
      salesResult.error,
      expensesResult.error,
      productsResult.error,
      movementsResult.error,
    ].find(Boolean)

    if (failed) {
      setError(failed.message)
    } else {
      setSales(salesResult.data || [])
      setExpenses(expensesResult.data || [])
      setProducts(productsResult.data || [])
      setStockMovements(movementsResult.data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [user?.id])

  const money = value =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 2,
    }).format(Number(value) || 0)

  const revenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total_amount || 0), 0
  )

  const spending = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0), 0
  )

  const stockValue = products.reduce(
    (sum, product) =>
      sum + Number(product.cost_price || 0) *
      Number(product.quantity || 0), 0
  )

  const lowStock = products.filter(
    product =>
      Number(product.quantity) <=
      Number(product.low_stock_threshold)
  ).length

  const productMargins = products.map(product => {
    const cost = Number(product.cost_price) || 0
    const price = Number(product.selling_price) || 0
    const profit = price - cost

    return {
      ...product,
      estimatedProfit: profit,
      marginPercent: price > 0 ? (profit / price) * 100 : 0
    }
  })

  const currentMonth = new Date().toLocaleDateString('en-CA').slice(0, 7)

  const monthlySales = sales
    .filter(sale => String(sale.sale_date || '').slice(0, 7) === currentMonth)
    .reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0)

  const monthlyExpenses = expenses
    .filter(expense => String(expense.expense_date || '').slice(0, 7) === currentMonth)
    .reduce((sum, expense) => sum + Number(expense.amount || 0), 0)

  const expenseBreakdown = Object.values(
    expenses.reduce((groups, expense) => {
      const category = expense.category || 'Other'
      if (!groups[category]) {
        groups[category] = { category, total: 0, count: 0 }
      }
      groups[category].total += Number(expense.amount) || 0
      groups[category].count += 1
      return groups
    }, {})
  ).sort((a, b) => b.total - a.total)

  const today = new Date()
  const dateKey = date => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (6 - index))
    const key = dateKey(date)
    const daySales = sales
      .filter(sale => sale.sale_date === key)
      .reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0)

    return {
      date: key,
      label: date.toLocaleDateString('en-NG', {
        weekday: 'short',
        day: 'numeric'
      }),
      total: daySales
    }
  })

  const bestSalesDay = lastSevenDays.reduce(
    (best, day) => day.total > best.total ? day : best,
    { date: '', label: 'No sales yet', total: 0 }
  )

  const exportCsv = (filename, rows) => {
    if (!rows.length) {
      setError('There are no records to export yet.')
      return
    }

    const escapeCsv = value => {
      const text = String(value ?? '')
      return '"' + text.replace(/"/g, '""') + '"'
    }

    const csv = rows.map(row => row.map(escapeCsv).join(',')).join('\\r\\n')
    const blob = new Blob(['\\uFEFF', csv], {
      type: 'text/csv;charset=utf-8;'
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setError('')
  }

  return (
    <div className="bm">
      <header className="bm-header">
        <div>
          <span className="bm-eyebrow">YOUR BUSINESS, ORGANIZED</span>
          <h2>Business Manager</h2>
          <p>Track your money, sales, expenses and products.</p>
        </div>
        <button className="bm-refresh" onClick={loadData}>
          Refresh
        </button>
      </header>

      <nav className="bm-tabs">
        {['Overview', 'Sales', 'Expenses', 'Inventory', 'Stock History', 'Reports', 'Credit & Debt'].map(item => (
          <button
            key={item}
            className={tab === item ? 'active' : ''}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      {error && (
        <div className="bm-error">
          Could not load business data: {error}
        </div>
      )}

      {loading ? (
        <div className="bm-empty">Loading your business data...</div>
      ) : (
        <>
          {tab === 'Overview' && (
            <>
              <div className="bm-stats">
                <article className="bm-card">
                  <span>Total Sales</span>
                  <strong>{money(revenue)}</strong>
                  <small>{sales.length} sales recorded</small>
                </article>

                <article className="bm-card">
                  <span>Total Expenses</span>
                  <strong>{money(spending)}</strong>
                  <small>{expenses.length} expenses recorded</small>
                </article>

                <article className="bm-card">
                  <span>Estimated Balance</span>
                  <strong>{money(revenue - spending)}</strong>
                  <small>Sales minus recorded expenses</small>
                </article>

                <article className="bm-card">
                  <span>Products</span>
                  <strong>{products.length}</strong>
                  <small>{lowStock} low-stock items</small>
                </article>
              </div>

              <div className="bm-stats">
                <article className="bm-card">
                  <span>Sales This Month</span>
                  <strong>{money(monthlySales)}</strong>
                  <small>Recorded sales this month</small>
                </article>

                <article className="bm-card">
                  <span>Expenses This Month</span>
                  <strong>{money(monthlyExpenses)}</strong>
                  <small>Recorded expenses this month</small>
                </article>

                <article className="bm-card">
                  <span>Monthly Difference</span>
                  <strong>{money(monthlySales - monthlyExpenses)}</strong>
                  <small>Before other unrecorded costs</small>
                </article>
              </div>

              <section className="bm-panel">
                <h3>Product Profit Margins</h3>
                <p>
                  Estimated profit per item, based on current recorded
                  cost and selling prices.
                </p>

                {productMargins.length === 0 ? (
                  <div className="bm-placeholder">
                    Add products to view their estimated profit margins.
                  </div>
                ) : (
                  <div className="bm-table-wrap">
                    <table className="bm-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Cost Price</th>
                          <th>Selling Price</th>
                          <th>Profit per Item</th>
                          <th>Margin</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productMargins.map(product => (
                          <tr key={product.id}>
                            <td>{product.name}</td>
                            <td>{money(product.cost_price)}</td>
                            <td>{money(product.selling_price)}</td>
                            <td>{money(product.estimatedProfit)}</td>
                            <td>{product.marginPercent.toFixed(1)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="bm-panel">
                <h3>Business Snapshot</h3>
                <p>
                  Inventory cost value: <strong>{money(stockValue)}</strong>
                </p>
                <p>
                  Keep your sales, spending and stock records up to date
                  to understand how your business is performing.
                </p>
              </section>
            </>
          )}

          {tab === 'Sales' && (
            <section className="bm-panel">
              <h3>Record a Sale</h3>
              <p>Record a service or sell an inventory product.</p>

              <form className="bm-form" onSubmit={async (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const data = new FormData(form)
                const quantity = Number(data.get('quantity'))
                const price = Number(data.get('unit_price'))
                const notes = String(data.get('notes') || '').trim()
                const paymentMethod = String(data.get('payment_method') || '')
                const saleDate = String(data.get('sale_date') || '')
                const productId = String(data.get('product_id') || '')
                const selectedProduct = products.find(
                  product => product.id === productId
                )

                if (!user?.id || !Number.isInteger(quantity) ||
                    quantity <= 0 || !Number.isFinite(price) || price < 0) {
                  setError('Enter a valid quantity and price.')
                  return
                }

                if (saleType === 'product') {
                  if (!selectedProduct) {
                    setError('Select an inventory product.')
                    return
                  }

                  if (quantity > Number(selectedProduct.quantity)) {
                    setError(
                      `Only ${selectedProduct.quantity} item(s) are available.`
                    )
                    return
                  }

                  const { error: saveError } = await supabase.rpc(
                    'record_skillbiz_sale',
                    {
                      p_product_id: selectedProduct.id,
                      p_quantity: quantity,
                      p_unit_price: price,
                      p_payment_method: paymentMethod,
                      p_sale_date: saleDate,
                      p_notes: notes || null,
                    }
                  )

                  if (saveError) {
                    setError(saveError.message)
                    return
                  }
                } else {
                  const productName = String(
                    data.get('product_name') || ''
                  ).trim()

                  if (!productName) {
                    setError('Enter the service name.')
                    return
                  }

                  const { error: saveError } = await supabase
                    .from('skillbiz_sales')
                    .insert([{
                      user_id: user.id,
                      product_name: productName,
                      quantity,
                      unit_price: price,
                      total_amount: quantity * price,
                      payment_method: paymentMethod,
                      sale_date: saleDate,
                      notes,
                    }])

                  if (saveError) {
                    setError(saveError.message)
                    return
                  }
                }

                form.reset()
                setSaleType('service')
                setSelectedSaleProductId('')
                setUnitPrice('')
                setError('')
                await loadData()
              }}>
                <label>
                  Sale type
                  <select
                    name="sale_type"
                    value={saleType}
                    onChange={event => {
                      setSaleType(event.target.value)
                      setSelectedSaleProductId('')
                      setUnitPrice('')
                    }}
                  >
                    <option value="service">Service</option>
                    <option value="product">Physical product</option>
                  </select>
                </label>

                {saleType === 'product' ? (
                  <label>
                    Inventory product
                    <select
                      name="product_id"
                      value={selectedSaleProductId}
                      required
                      onChange={event => {
                        const id = event.target.value
                        const product = products.find(
                          item => item.id === id
                        )
                        setSelectedSaleProductId(id)
                        setUnitPrice(
                          product ? String(product.selling_price) : ''
                        )
                      }}
                    >
                      <option value="">Choose a product</option>
                      {products.map(product => (
                        <option
                          key={product.id}
                          value={product.id}
                          disabled={Number(product.quantity) <= 0}
                        >
                          {product.name} — {product.quantity} available
                        </option>
                      ))}
                    </select>
                    {selectedSaleProductId && (
                      <small>
                        Available stock: {
                          products.find(
                            item => item.id === selectedSaleProductId
                          )?.quantity ?? 0
                        }
                      </small>
                    )}
                  </label>
                ) : (
                  <label>
                    Service name
                    <input
                      name="product_name"
                      required
                      maxLength="120"
                      placeholder="e.g. Graphic design"
                    />
                  </label>
                )}

                <div className="bm-form-row">
                  <label>
                    Quantity
                    <input name="quantity" type="number" min="1"
                      step="1" defaultValue="1" required />
                  </label>
                  <label>
                    Price per item (₦)
                    <input
                      name="unit_price"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={unitPrice}
                      onChange={event => setUnitPrice(event.target.value)}
                      placeholder="0.00"
                    />
                  </label>
                </div>

                <label>
                  Payment method
                  <select name="payment_method" defaultValue="Cash">
                    <option>Cash</option>
                    <option>Bank Transfer</option>
                    <option>POS</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Sale date
                  <input name="sale_date" type="date"
                    defaultValue={new Date().toLocaleDateString('en-CA')}
                    required />
                </label>

                <label>
                  Notes (optional)
                  <textarea name="notes" rows="2"
                    placeholder="Additional details" />
                </label>

                <button className="bm-submit" type="submit">
                  Save Sale
                </button>
              </form>

              <div className="bm-placeholder">
                <strong>Sales summary</strong><br />
                Records: {sales.length}<br />
                Total revenue: {money(revenue)}
              </div>

              {sales.length > 0 && (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Product / Service</th>
                        <th>Quantity</th>
                        <th>Total</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map(sale => (
                        <tr key={sale.id}>
                          <td>{sale.product_name}</td>
                          <td>{sale.quantity}</td>
                          <td>{money(sale.total_amount)}</td>
                          <td>{sale.sale_date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === 'Expenses' && (
            <section className="bm-panel">
              <h3>Record an Expense</h3>
              <p>Track money spent on running your business.</p>

              <form className="bm-form" onSubmit={async (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const data = new FormData(form)
                const amount = Number(data.get('amount'))

                if (!user?.id || !Number.isFinite(amount) || amount <= 0) {
                  setError('Enter a valid expense amount.')
                  return
                }

                const { error: saveError } = await supabase
                  .from('skillbiz_expenses')
                  .insert([{
                    user_id: user.id,
                    category: data.get('category'),
                    description: String(data.get('description')).trim(),
                    amount,
                    expense_date: data.get('expense_date')
                  }])

                if (saveError) {
                  setError(saveError.message)
                  return
                }

                form.reset()
                setError('')
                await loadData()
              }}>
                <label>
                  Expense category
                  <select name="category" defaultValue="Materials" required>
                    <option>Materials</option>
                    <option>Transport</option>
                    <option>Rent</option>
                    <option>Electricity</option>
                    <option>Internet and Data</option>
                    <option>Equipment</option>
                    <option>Staff Wages</option>
                    <option>Marketing</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Description
                  <input name="description" required maxLength="200"
                    placeholder="e.g. Materials purchased for a job" />
                </label>

                <label>
                  Amount spent (₦)
                  <input name="amount" type="number" min="0.01"
                    step="0.01" required placeholder="0.00" />
                </label>

                <label>
                  Expense date
                  <input name="expense_date" type="date"
                    defaultValue={new Date().toLocaleDateString('en-CA')}
                    required />
                </label>

                <button className="bm-submit" type="submit">
                  Save Expense
                </button>
              </form>

              <div className="bm-placeholder">
                <strong>Expense summary</strong><br />
                Records: {expenses.length}<br />
                Total spending: {money(spending)}
              </div>

              {expenses.length > 0 && (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Description</th>
                        <th>Amount</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map(expense => (
                        <tr key={expense.id}>
                          <td>{expense.category}</td>
                          <td>{expense.description}</td>
                          <td>{money(expense.amount)}</td>
                          <td>{expense.expense_date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === 'Inventory' && (
            <section className="bm-panel">
              <h3>Add a Product</h3>
              <p>Manage products, prices and stock levels.</p>

              <form className="bm-form" onSubmit={async (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const data = new FormData(form)
                const quantity = Number(data.get('quantity'))
                const cost = Number(data.get('cost_price'))
                const price = Number(data.get('selling_price'))
                const threshold = Number(data.get('low_stock_threshold'))

                if (
                  !user?.id ||
                  quantity < 0 ||
                  cost < 0 ||
                  price < 0 ||
                  threshold < 0
                ) {
                  setError('Enter valid product values.')
                  return
                }

                const { error: saveError } = await supabase
                  .from('skillbiz_products')
                  .insert([{
                    user_id: user.id,
                    name: String(data.get('name')).trim(),
                    sku: String(data.get('sku') || '').trim() || null,
                    cost_price: cost,
                    selling_price: price,
                    quantity,
                    low_stock_threshold: threshold
                  }])

                if (saveError) {
                  setError(saveError.message)
                  return
                }

                form.reset()
                setError('')
                await loadData()
              }}>
                <label>
                  Product name
                  <input name="name" required maxLength="120"
                    placeholder="e.g. Essential T-shirt" />
                </label>

                <label>
                  SKU code (optional)
                  <input name="sku" maxLength="80"
                    placeholder="e.g. TEE-BLK-001" />
                </label>

                <div className="bm-form-row">
                  <label>
                    Cost price (₦)
                    <input name="cost_price" type="number"
                      min="0" step="0.01" required placeholder="0" />
                  </label>

                  <label>
                    Selling price (₦)
                    <input name="selling_price" type="number"
                      min="0" step="0.01" required placeholder="0" />
                  </label>
                </div>

                <div className="bm-form-row">
                  <label>
                    Quantity in stock
                    <input name="quantity" type="number"
                      min="0" step="1" required defaultValue="0" />
                  </label>

                  <label>
                    Low-stock alert level
                    <input name="low_stock_threshold" type="number"
                      min="0" step="1" required defaultValue="5" />
                  </label>
                </div>

                <button className="bm-submit" type="submit">
                  Add Product
                </button>
              </form>

              {editingProduct && (
                <div className="bm-panel">
                  <h3>Edit Product</h3>

                  <form className="bm-form" onSubmit={async (event) => {
                    event.preventDefault()
                    const form = event.currentTarget
                    const data = new FormData(form)
                    const name = String(data.get('name') || '').trim()
                    const sku = String(data.get('sku') || '').trim()
                    const cost = Number(data.get('cost_price'))
                    const price = Number(data.get('selling_price'))
                    const quantity = Number(data.get('quantity'))
                    const threshold = Number(data.get('low_stock_threshold'))

                    if (
                      !user?.id ||
                      !name ||
                      !Number.isFinite(cost) || cost < 0 ||
                      !Number.isFinite(price) || price < 0 ||
                      !Number.isInteger(quantity) || quantity < 0 ||
                      !Number.isInteger(threshold) || threshold < 0
                    ) {
                      setError('Enter valid product values. Quantity and alert level must be whole numbers.')
                      return
                    }

                    const { error: updateError } = await supabase
                      .from('skillbiz_products')
                      .update({
                        name,
                        sku: sku || null,
                        cost_price: cost,
                        selling_price: price,
                        quantity,
                        low_stock_threshold: threshold,
                        updated_at: new Date().toISOString()
                      })
                      .eq('id', editingProduct.id)
                      .eq('user_id', user.id)

                    if (updateError) {
                      setError(updateError.message)
                      return
                    }

                    setEditingProduct(null)
                    setError('')
                    await loadData()
                  }}>
                    <label>
                      Product name
                      <input name="name" required maxLength="120"
                        defaultValue={editingProduct.name} />
                    </label>

                    <label>
                      SKU code (optional)
                      <input name="sku" maxLength="80"
                        defaultValue={editingProduct.sku || ''} />
                    </label>

                    <div className="bm-form-row">
                      <label>
                        Cost price (₦)
                        <input name="cost_price" type="number" min="0"
                          step="0.01" required
                          defaultValue={editingProduct.cost_price} />
                      </label>

                      <label>
                        Selling price (₦)
                        <input name="selling_price" type="number" min="0"
                          step="0.01" required
                          defaultValue={editingProduct.selling_price} />
                      </label>
                    </div>

                    <div className="bm-form-row">
                      <label>
                        Quantity in stock
                        <input name="quantity" type="number" min="0"
                          step="1" required
                          defaultValue={editingProduct.quantity} />
                      </label>

                      <label>
                        Low-stock alert level
                        <input name="low_stock_threshold" type="number"
                          min="0" step="1" required
                          defaultValue={editingProduct.low_stock_threshold} />
                      </label>
                    </div>

                    <div className="bm-form-row">
                      <button className="bm-submit" type="submit">
                        Save Changes
                      </button>
                      <button type="button" className="bm-refresh"
                        onClick={() => setEditingProduct(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {selectedStockProduct && (
                <div className="bm-panel">
                  <h3>Adjust Stock: {selectedStockProduct.name}</h3>
                  <p>
                    Current quantity: <strong>{selectedStockProduct.quantity}</strong>.
                    Enter a positive number to add stock or a negative number
                    to remove stock.
                  </p>

                  <form className="bm-form" onSubmit={async (event) => {
                    event.preventDefault()
                    const form = event.currentTarget
                    const data = new FormData(form)
                    const change = Number(data.get('quantity_change'))
                    const reason = String(data.get('reason') || '').trim()

                    if (
                      !user?.id ||
                      !Number.isInteger(change) ||
                      change === 0 ||
                      !reason ||
                      reason.length > 250
                    ) {
                      setError('Enter a non-zero whole-number stock change and a reason of up to 250 characters.')
                      return
                    }

                    const { error: adjustError } = await supabase.rpc(
                      'adjust_skillbiz_stock',
                      {
                        p_product_id: selectedStockProduct.id,
                        p_change: change,
                        p_reason: reason
                      }
                    )

                    if (adjustError) {
                      setError(adjustError.message)
                      return
                    }

                    setSelectedStockProduct(null)
                    setError('')
                    await loadData()
                  }}>
                    <label>
                      Quantity change (+ to add, - to remove)
                      <input
                        name="quantity_change"
                        type="number"
                        step="1"
                        required
                        placeholder="e.g. 10 or -2"
                      />
                    </label>

                    <label>
                      Reason
                      <select name="reason" required defaultValue="">
                        <option value="" disabled>Select a reason</option>
                        <option value="New stock received">New stock received</option>
                        <option value="Items sold">Items sold</option>
                        <option value="Damaged goods">Damaged goods</option>
                        <option value="Stock correction">Stock correction</option>
                        <option value="Returned goods">Returned goods</option>
                        <option value="Other">Other</option>
                      </select>
                    </label>

                    <div className="bm-form-row">
                      <button className="bm-submit" type="submit">
                        Save Stock Adjustment
                      </button>
                      <button
                        type="button"
                        className="bm-refresh"
                        onClick={() => setSelectedStockProduct(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <h3>Product Inventory ({products.length})</h3>

              {products.length === 0 ? (
                <div className="bm-placeholder">
                  No products yet. Add your first product above.
                </div>
              ) : (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Quantity</th>
                        <th>Cost Price</th>
                        <th>Selling Price</th>
                        <th>Stock Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(product => (
                        <tr key={product.id}>
                          <td>{product.name}</td>
                          <td>{product.sku || '—'}</td>
                          <td>{product.quantity}</td>
                          <td>{money(product.cost_price)}</td>
                          <td>{money(product.selling_price)}</td>
                          <td>
                            {Number(product.quantity) <= 0
                              ? '🔴 Out of stock'
                              : Number(product.quantity) <=
                                Number(product.low_stock_threshold)
                                ? '⚠️ Low stock'
                                : '🟢 In stock'}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="bm-refresh"
                              onClick={() => {
                                setEditingProduct(product)
                                setError('')
                              }}
                            >
                              Edit
                            </button>
                            {' '}
                            <button
                              type="button"
                              className="bm-refresh"
                              onClick={() => {
                                setSelectedStockProduct(product)
                                setError('')
                              }}
                            >
                              Adjust Stock
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="bm-placeholder">
                Total inventory cost value: <strong>{money(stockValue)}</strong>
                <br />
                Products requiring restocking: <strong>{lowStock}</strong>
              </div>
            </section>
          )}

          {tab === 'Reports' && (
            <section className="bm-panel">
              <h3>Business Reports</h3>
              <p>Understand your recent sales, spending and business records.</p>

              <div className="bm-stats">
                <article className="bm-card">
                  <span>Sales — last 7 days</span>
                  <strong>{money(lastSevenDays.reduce((sum, day) => sum + day.total, 0))}</strong>
                </article>
                <article className="bm-card">
                  <span>Best sales day</span>
                  <strong>{bestSalesDay.label}</strong>
                  <small>{money(bestSalesDay.total)}</small>
                </article>
                <article className="bm-card">
                  <span>All-time estimated balance</span>
                  <strong>{money(revenue - spending)}</strong>
                </article>
                <article className="bm-card">
                  <span>Inventory cost value</span>
                  <strong>{money(stockValue)}</strong>
                </article>
              </div>

              <h3>Sales Trends — Last 7 Days</h3>
              {lastSevenDays.map(day => {
                const maxSales = Math.max(
                  1,
                  ...lastSevenDays.map(item => item.total)
                )
                const width = (day.total / maxSales) * 100

                return (
                  <div key={day.date} style={{ marginBottom: '16px' }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '12px',
                      marginBottom: '5px'
                    }}>
                      <span>{day.label}</span>
                      <strong>{money(day.total)}</strong>
                    </div>
                    <div style={{
                      height: '10px',
                      background: 'var(--border-color, #e5e7eb)',
                      borderRadius: '8px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${width}%`,
                        height: '100%',
                        background: 'var(--accent, #2c7be5)',
                        borderRadius: '8px'
                      }} />
                    </div>
                  </div>
                )
              })}

              <h3>Expense Breakdown by Category</h3>
              {expenseBreakdown.length === 0 ? (
                <div className="bm-placeholder">
                  No expenses recorded yet. Add expenses to see the breakdown.
                </div>
              ) : (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Records</th>
                        <th>Total spent</th>
                        <th>Share of expenses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenseBreakdown.map(item => (
                        <tr key={item.category}>
                          <td>{item.category}</td>
                          <td>{item.count}</td>
                          <td>{money(item.total)}</td>
                          <td>
                            {spending > 0
                              ? `${((item.total / spending) * 100).toFixed(1)}%`
                              : '0%'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h3>Export Your Business Data</h3>
              <p>Download CSV files that can be opened in Excel or Google Sheets.</p>
              <div className="bm-form">
                <button
                  type="button"
                  className="bm-submit"
                  onClick={() => exportCsv('skillbiz-sales.csv', [
                    ['Date', 'Product or Service', 'Quantity', 'Unit Price', 'Total', 'Payment Method', 'Notes'],
                    ...sales.map(item => [
                      item.sale_date,
                      item.product_name,
                      item.quantity,
                      item.unit_price,
                      item.total_amount,
                      item.payment_method,
                      item.notes
                    ])
                  ])}
                >
                  Export Sales CSV
                </button>
                <button
                  type="button"
                  className="bm-submit"
                  onClick={() => exportCsv('skillbiz-expenses.csv', [
                    ['Date', 'Category', 'Description', 'Amount'],
                    ...expenses.map(item => [
                      item.expense_date,
                      item.category,
                      item.description,
                      item.amount
                    ])
                  ])}
                >
                  Export Expenses CSV
                </button>
                <button
                  type="button"
                  className="bm-submit"
                  onClick={() => exportCsv('skillbiz-stock-history.csv', [
                    ['Date', 'Product', 'Quantity Change', 'Quantity Before', 'Quantity After', 'Reason'],
                    ...stockMovements.map(item => [
                      item.created_at,
                      products.find(product => product.id === item.product_id)?.name || 'Product unavailable',
                      item.quantity_change,
                      item.quantity_before,
                      item.quantity_after,
                      item.reason
                    ])
                  ])}
                >
                  Export Stock History CSV
                </button>
              </div>
            </section>
          )}

          {tab === 'Stock History' && (
            <section className="bm-panel">
              <h3>Stock Movement History</h3>
              <p>Review recorded stock additions and removals.</p>

              {stockMovements.length === 0 ? (
                <div className="bm-placeholder">
                  No stock adjustments recorded yet. Use Adjust Stock in
                  Inventory to record your first movement.
                </div>
              ) : (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Product</th>
                        <th>Change</th>
                        <th>Before</th>
                        <th>After</th>
                        <th>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockMovements.map(movement => {
                        const product = products.find(
                          item => item.id === movement.product_id
                        )

                        return (
                          <tr key={movement.id}>
                            <td>
                              {new Date(movement.created_at).toLocaleString()}
                            </td>
                            <td>{product?.name || 'Product unavailable'}</td>
                            <td>
                              {Number(movement.quantity_change) > 0 ? '+' : ''}
                              {movement.quantity_change}
                            </td>
                            <td>{movement.quantity_before}</td>
                            <td>{movement.quantity_after}</td>
                            <td>{movement.reason}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === 'Credit & Debt' && (
            <CreditLedger
              user={user}
              products={products}
              onRefresh={loadData}
            />
          )}
        </>
      )}
    </div>
  )
}
