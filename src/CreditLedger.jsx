import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'

const today = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function CreditLedger({ user, products = [], onRefresh }) {
  const [customers, setCustomers] = useState([])
  const [balances, setBalances] = useState([])
  const [repayments, setRepayments] = useState([])
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [selectedCreditId, setSelectedCreditId] = useState('')
  const [saleType, setSaleType] = useState('service')
  const [productId, setProductId] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const money = value => new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2
  }).format(Number(value) || 0)

  const loadLedger = useCallback(async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    const [customerResult, balanceResult, repaymentResult] = await Promise.all([
      supabase.from('skillbiz_customers')
        .select('*').eq('user_id', user.id)
        .order('full_name', { ascending: true }),
      supabase.from('skillbiz_credit_balances')
        .select('*').eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('skillbiz_credit_repayments')
        .select('*').eq('user_id', user.id)
        .order('payment_date', { ascending: false })
    ])

    const failed = [
      customerResult.error,
      balanceResult.error,
      repaymentResult.error
    ].find(Boolean)

    if (failed) {
      setError(failed.message)
    } else {
      const nextCustomers = customerResult.data || []
      setCustomers(nextCustomers)
      setBalances(balanceResult.data || [])
      setRepayments(repaymentResult.data || [])

      if (selectedCustomerId && !nextCustomers.some(item => item.id === selectedCustomerId)) {
        setSelectedCustomerId('')
      }
    }

    setLoading(false)
  }, [user?.id, selectedCustomerId])

  useEffect(() => {
    loadLedger()
  }, [loadLedger])

  const outstanding = balances.reduce(
    (sum, item) => sum + Math.max(0, Number(item.outstanding_balance) || 0), 0
  )

  const overdue = balances
    .filter(item => item.status === 'Overdue')
    .reduce((sum, item) => sum + Math.max(0, Number(item.outstanding_balance) || 0), 0)

  const paidTotal = repayments.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  )

  const customerBalances = useMemo(
    () => balances.filter(item => item.customer_id === selectedCustomerId),
    [balances, selectedCustomerId]
  )

  const selectedCredit = balances.find(
    item => item.credit_sale_id === selectedCreditId
  )

  const customerRepayments = repayments.filter(item =>
    customerBalances.some(credit => credit.credit_sale_id === item.credit_sale_id)
  )

  async function saveCustomer(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const fullName = String(data.get('full_name') || '').trim()

    if (!fullName || !user?.id) {
      setError('Enter the customer name.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    const { error: saveError } = await supabase
      .from('skillbiz_customers')
      .insert([{
        user_id: user.id,
        full_name: fullName,
        phone: String(data.get('phone') || '').trim() || null,
        email: String(data.get('email') || '').trim() || null,
        address: String(data.get('address') || '').trim() || null,
        notes: String(data.get('customer_notes') || '').trim() || null
      }])

    if (saveError) {
      setError(saveError.message)
    } else {
      form.reset()
      setNotice('Customer registered successfully.')
      await loadLedger()
    }

    setSaving(false)
  }

  async function saveCreditSale(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)

    const customerId = String(data.get('customer_id') || '')
    const quantity = Number(data.get('quantity'))
    const price = Number(data.get('unit_price'))
    const saleDate = String(data.get('sale_date') || '')
    const dueDate = String(data.get('due_date') || '')
    const isProduct = saleType === 'product'
    const selectedProduct = products.find(item => item.id === productId)
    const serviceName = String(data.get('service_name') || '').trim()

    if (!customerId) {
      setError('Choose a customer for this credit sale.')
      return
    }

    if (!Number.isInteger(quantity) || quantity <= 0 ||
        !Number.isFinite(price) || price <= 0) {
      setError('Enter a valid quantity and selling price.')
      return
    }

    if (!saleDate || !dueDate || dueDate < saleDate) {
      setError('The due date must be on or after the sale date.')
      return
    }

    if (isProduct && !selectedProduct) {
      setError('Choose an inventory product.')
      return
    }

    if (isProduct && quantity > Number(selectedProduct.quantity)) {
      setError(`Only ${selectedProduct.quantity} item(s) are available.`)
      return
    }

    if (!isProduct && !serviceName) {
      setError('Enter the service name.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    const { error: saveError } = await supabase.rpc(
      'record_skillbiz_credit_sale',
      {
        p_customer_id: customerId,
        p_product_id: isProduct ? selectedProduct.id : null,
        p_service_name: isProduct ? null : serviceName,
        p_quantity: quantity,
        p_unit_price: price,
        p_sale_date: saleDate,
        p_due_date: dueDate,
        p_notes: String(data.get('sale_notes') || '').trim() || null
      }
    )

    if (saveError) {
      setError(saveError.message)
    } else {
      form.reset()
      setSaleType('service')
      setProductId('')
      setUnitPrice('')
      setNotice('Credit sale recorded successfully.')
      await loadLedger()
      if (onRefresh) await onRefresh()
    }

    setSaving(false)
  }

  async function saveRepayment(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)

    const creditSaleId = String(data.get('credit_sale_id') || '')
    const amount = Number(data.get('amount'))
    const paymentMethod = String(data.get('payment_method') || 'Cash')
    const paymentDate = String(data.get('payment_date') || '')

    if (!creditSaleId || !Number.isFinite(amount) || amount <= 0) {
      setError('Choose a credit sale and enter a valid amount.')
      return
    }

    const credit = balances.find(
      item => item.credit_sale_id === creditSaleId
    )

    if (!credit || amount > Number(credit.outstanding_balance)) {
      setError('Repayment cannot exceed the outstanding balance.')
      return
    }

    if (!paymentDate) {
      setError('Choose the payment date.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    const { error: saveError } = await supabase.rpc(
      'record_skillbiz_credit_repayment',
      {
        p_credit_sale_id: creditSaleId,
        p_amount: amount,
        p_payment_method: paymentMethod,
        p_payment_date: paymentDate,
        p_notes: String(data.get('repayment_notes') || '').trim() || null
      }
    )

    if (saveError) {
      setError(saveError.message)
    } else {
      form.reset()
      setSelectedCreditId('')
      setNotice('Repayment recorded successfully.')
      await loadLedger()
    }

    setSaving(false)
  }

  function downloadCSV(filename, rows) {
    if (!rows.length) {
      setError('There are no records to export.')
      return
    }

    const escapeCSV = value => {
      const text = String(value ?? '')
      return `"${text.replace(/"/g, '""')}"`
    }

    const csv = [
      Object.keys(rows[0]).map(escapeCSV).join(','),
      ...rows.map(row => Object.values(row).map(escapeCSV).join(','))
    ].join('\\n')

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
  }

  function exportCreditBalances() {
    downloadCSV('skillbiz-credit-balances.csv', balances.map(item => {
      const customer = customers.find(person => person.id === item.customer_id)

      return {
        Customer: item.customer_name,
        Phone: customer?.phone || '',
        Email: customer?.email || '',
        Address: customer?.address || '',
        'Credit Amount': item.credit_amount,
        'Amount Paid': item.amount_paid,
        'Outstanding Balance': item.outstanding_balance,
        'Due Date': item.due_date,
        Status: item.status
      }
    }))
  }

  function exportRepayments() {
    downloadCSV('skillbiz-credit-repayments.csv', repayments.map(item => {
      const credit = balances.find(
        entry => entry.credit_sale_id === item.credit_sale_id
      )
      const customer = customers.find(
        person => person.id === credit?.customer_id
      )

      return {
        Customer: customer?.full_name || credit?.customer_name || '',
        Phone: customer?.phone || '',
        Amount: item.amount,
        'Payment Method': item.payment_method,
        'Payment Date': item.payment_date,
        Notes: item.notes || ''
      }
    }))
  }

  if (loading) {
    return (
      <section className="bm-panel">
        <div className="bm-empty">Loading credit ledger...</div>
      </section>
    )
  }

  return (
    <div className="credit-ledger">
      {error && <div className="bm-error">{error}</div>}

      <section className="cl-summary-grid">
        <article className="bm-panel">
          <span>Total Outstanding</span>
          <h3>{money(outstanding)}</h3>
        </article>
        <article className="bm-panel">
          <span>Overdue Balance</span>
          <h3>{money(overdue)}</h3>
        </article>
        <article className="bm-panel">
          <span>Repayments Received</span>
          <h3>{money(paidTotal)}</h3>
        </article>
        <article className="bm-panel">
          <span>Registered Customers</span>
          <h3>{customers.length}</h3>
        </article>
      </section>
      <section className="bm-panel">
        <div className="cl-section-heading">
          <div>
            <h3>Customer Credit Balances</h3>
            <p>Track every credit sale and the amount each customer still owes.</p>
          </div>
          <button type="button" className="bm-submit"
            onClick={exportCreditBalances}>
            Export Balances CSV
          </button>
        </div>

        {balances.length === 0 ? (
          <div className="bm-placeholder">
            No credit sales recorded yet.
          </div>
        ) : (
          <div className="cl-table-wrap">
            <table className="cl-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Credit Amount</th>
                  <th>Paid</th>
                  <th>Outstanding</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {balances.map(item => (
                  <tr key={item.credit_sale_id}>
                    <td>
                      <strong>{item.customer_name}</strong>
                      <small>{item.customer_phone || 'No phone number'}</small>
                    </td>
                    <td>{money(item.credit_amount)}</td>
                    <td>{money(item.amount_paid)}</td>
                    <td><strong>{money(item.outstanding_balance)}</strong></td>
                    <td>{item.due_date}</td>
                    <td>
                      <span className={`cl-status cl-status-${String(item.status).toLowerCase()}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {notice && <div className="cl-notice" role="status">{notice}</div>}
      <section className="bm-panel">
        <h3>Register a Customer</h3>
        <p>Add the customer who will receive goods or services on credit.</p>

        <form className="bm-form" onSubmit={saveCustomer}>
          <label>
            Customer name
            <input
              name="full_name"
              required
              maxLength="120"
              placeholder="e.g. Chinedu Okafor"
            />
          </label>

          <label>
            Phone number <span>(recommended)</span>
            <input
              name="phone"
              type="tel"
              maxLength="40"
              placeholder="e.g. 08012345678"
            />
          </label>

          <label>
            Email address <span>(optional)</span>
            <input
              name="email"
              type="email"
              maxLength="160"
              placeholder="customer@example.com"
            />
          </label>

          <label>
            Address / location <span>(optional)</span>
            <input
              name="address"
              maxLength="240"
              placeholder="e.g. Wuse 2, Abuja"
            />
          </label>

          <label>
            Customer notes <span>(optional)</span>
            <textarea
              name="customer_notes"
              rows="2"
              maxLength="1000"
              placeholder="Useful details to remember about this customer"
            />
          </label>

          <button className="bm-submit" type="submit" disabled={saving}>
            {saving ? 'Saving customer...' : 'Add Customer'}
          </button>
        </form>
      </section>

      <section className="bm-panel">
        <h3>Record a Credit Sale</h3>
        <p>Record goods or services supplied to a customer who will pay later.</p>

        {customers.length === 0 ? (
          <div className="bm-placeholder">
            Add a customer first before recording a credit sale.
          </div>
        ) : (
          <form className="bm-form" onSubmit={saveCreditSale}>
            <label>
              Customer
              <select name="customer_id" required defaultValue="">
                <option value="">Choose a customer</option>
                {customers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.full_name}{customer.phone ? ` — ${customer.phone}` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label>
              What was supplied?
              <select value={saleType} onChange={event => {
                setSaleType(event.target.value)
                setProductId('')
                setUnitPrice('')
              }}>
                <option value="service">Service</option>
                <option value="product">Physical product</option>
              </select>
            </label>

            {saleType === 'product' ? (
              <label>
                Inventory product
                <select value={productId} required onChange={event => {
                  const id = event.target.value
                  const product = products.find(item => item.id === id)
                  setProductId(id)
                  setUnitPrice(product ? String(product.selling_price) : '')
                }}>
                  <option value="">Choose a product</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}
                      disabled={Number(product.quantity) <= 0}>
                      {product.name} — {product.quantity} available
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Service name
                <input name="service_name" required maxLength="120"
                  placeholder="e.g. Electrical repairs" />
              </label>
            )}

            <div className="bm-form-row">
              <label>
                Quantity
                <input name="quantity" type="number" min="1" step="1"
                  defaultValue="1" required />
              </label>

              <label>
                Price per item (₦)
                <input name="unit_price" type="number" min="0.01"
                  step="0.01" required value={unitPrice}
                  onChange={event => setUnitPrice(event.target.value)}
                  placeholder="e.g. 15000" />
              </label>
            </div>

            <div className="bm-form-row">
              <label>
                Sale date
                <input name="sale_date" type="date"
                  defaultValue={today()} required />
              </label>

              <label>
                Payment due date
                <input name="due_date" type="date"
                  defaultValue={today()} min={today()} required />
              </label>
            </div>

            <label>
              Sale notes <span>(optional)</span>
              <textarea name="sale_notes" rows="2" maxLength="1000"
                placeholder="Any useful details about this sale" />
            </label>

            <button className="bm-submit" type="submit" disabled={saving}>
              {saving ? 'Recording sale...' : 'Record Credit Sale'}
            </button>
          </form>
        )}
      </section>

      <section className="bm-panel">
        <h3>Record a Repayment</h3>
        <p>Record a full or partial payment from a customer.</p>

        {balances.filter(item => Number(item.outstanding_balance) > 0).length === 0 ? (
          <div className="bm-placeholder">
            There are no outstanding credit balances to repay.
          </div>
        ) : (
          <form className="bm-form" onSubmit={saveRepayment}>
            <label>
              Credit sale
              <select
                name="credit_sale_id"
                required
                value={selectedCreditId}
                onChange={event => setSelectedCreditId(event.target.value)}
              >
                <option value="">Choose an outstanding credit sale</option>
                {balances
                  .filter(item => Number(item.outstanding_balance) > 0)
                  .map(item => (
                    <option key={item.credit_sale_id} value={item.credit_sale_id}>
                      {item.customer_name} — Balance: {money(item.outstanding_balance)}
                    </option>
                  ))}
              </select>
            </label>

            <div className="bm-form-row">
              <label>
                Amount received (₦)
                <input
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={selectedCredit ? selectedCredit.outstanding_balance : undefined}
                  required
                  placeholder="e.g. 5000"
                />
              </label>

              <label>
                Payment method
                <select name="payment_method" defaultValue="Cash" required>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="POS">POS</option>
                  <option value="Other">Other</option>
                </select>
              </label>
            </div>

            <label>
              Payment date
              <input name="payment_date" type="date"
                defaultValue={today()} required />
            </label>

            <label>
              Notes <span>(optional)</span>
              <textarea name="repayment_notes" rows="2" maxLength="1000"
                placeholder="e.g. Part payment received" />
            </label>

            <button className="bm-submit" type="submit" disabled={saving}>
              {saving ? 'Saving repayment...' : 'Record Repayment'}
            </button>
          </form>
        )}
      </section>

      <section className="bm-panel">
        <div className="cl-section-heading">
          <div>
            <h3>Customer Repayment History</h3>
            <p>View payments received from individual customers.</p>
          </div>
          <button type="button" className="bm-submit"
            onClick={exportRepayments}>
            Export Repayments CSV
          </button>
        </div>

        <label className="cl-customer-filter">
          Select customer
          <select
            value={selectedCustomerId}
            onChange={event => setSelectedCustomerId(event.target.value)}
          >
            <option value="">Choose a customer</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.full_name}
              </option>
            ))}
          </select>
        </label>

        {!selectedCustomerId ? (
          <div className="bm-placeholder">
            Select a customer to view their repayment history.
          </div>
        ) : customerBalances.length === 0 ? (
          <div className="bm-placeholder">
            This customer has no credit sales yet.
          </div>
        ) : customerRepayments.length === 0 ? (
          <div className="bm-placeholder">
            No repayments have been recorded for this customer yet.
          </div>
        ) : (
          <div className="cl-table-wrap">
            <table className="cl-table">
              <thead>
                <tr>
                  <th>Payment Date</th>
                  <th>Amount Received</th>
                  <th>Payment Method</th>
                  <th>Credit Sale</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {customerRepayments.map(payment => {
                  const credit = customerBalances.find(
                    item => item.credit_sale_id === payment.credit_sale_id
                  )

                  return (
                    <tr key={payment.id}>
                      <td>{payment.payment_date}</td>
                      <td><strong>{money(payment.amount)}</strong></td>
                      <td>{payment.payment_method}</td>
                      <td>{credit ? money(credit.credit_amount) : '—'}</td>
                      <td>{payment.notes || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
