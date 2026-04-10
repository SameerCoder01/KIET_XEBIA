import { useState, useCallback, useRef } from 'react';
import './App.css';

const BUTTONS = [
  { label: 'AC', type: 'function', id: 'btn-ac' },
  { label: '±',  type: 'secondary', id: 'btn-negate' },
  { label: '%',  type: 'secondary', id: 'btn-percent' },
  { label: '÷',  type: 'operator', value: '/', id: 'btn-divide' },

  { label: '7', type: 'number', id: 'btn-7' },
  { label: '8', type: 'number', id: 'btn-8' },
  { label: '9', type: 'number', id: 'btn-9' },
  { label: '×', type: 'operator', value: '*', id: 'btn-multiply' },

  { label: '4', type: 'number', id: 'btn-4' },
  { label: '5', type: 'number', id: 'btn-5' },
  { label: '6', type: 'number', id: 'btn-6' },
  { label: '−', type: 'operator', value: '-', id: 'btn-subtract' },

  { label: '1', type: 'number', id: 'btn-1' },
  { label: '2', type: 'number', id: 'btn-2' },
  { label: '3', type: 'number', id: 'btn-3' },
  { label: '+', type: 'operator', value: '+', id: 'btn-add' },

  { label: '0', type: 'number', id: 'btn-0', wide: true },
  { label: '.', type: 'number', id: 'btn-decimal' },
  { label: '=', type: 'equals', id: 'btn-equals' },
];

function formatNumber(num) {
  if (num === 'Error') return 'Error';
  const n = parseFloat(num);
  if (isNaN(n)) return '0';
  if (Number.isInteger(n) && n.toString().length <= 12) {
    return n.toLocaleString('en-US');
  }
  if (n.toString().length > 12) {
    return n.toExponential(4);
  }
  return n.toLocaleString('en-US', { maximumFractionDigits: 10 });
}

function calculate(a, b, op) {
  const numA = parseFloat(a);
  const numB = parseFloat(b);
  switch (op) {
    case '+': return numA + numB;
    case '-': return numA - numB;
    case '*': return numA * numB;
    case '/': return numB === 0 ? 'Error' : numA / numB;
    default: return numB;
  }
}

function App() {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [prevValue, setPrevValue] = useState(null);
  const [operator, setOperator] = useState(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const calculatorRef = useRef(null);

  const handleRipple = useCallback((e, btnElement) => {
    const rect = btnElement.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.classList.add('ripple');
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
    btnElement.appendChild(ripple);
    setTimeout(() => ripple.remove(), 500);
  }, []);

  const inputNumber = useCallback((num) => {
    if (waitingForOperand || justEvaluated) {
      setDisplay(num === '.' ? '0.' : num);
      setWaitingForOperand(false);
      if (justEvaluated) {
        setExpression('');
        setPrevValue(null);
        setOperator(null);
      }
      setJustEvaluated(false);
    } else {
      if (num === '.' && display.includes('.')) return;
      if (display === '0' && num !== '.') {
        setDisplay(num);
      } else {
        if (display.replace(/[^0-9]/g, '').length >= 15 && num !== '.') return;
        setDisplay(display + num);
      }
    }
  }, [display, waitingForOperand, justEvaluated]);

  const inputOperator = useCallback((op, label) => {
    const current = parseFloat(display);

    if (prevValue !== null && !waitingForOperand) {
      const result = calculate(prevValue, current, operator);
      const resultStr = result === 'Error' ? 'Error' : String(result);
      setDisplay(resultStr);
      setPrevValue(result === 'Error' ? null : result);
      setExpression(result === 'Error' ? '' : `${formatNumber(resultStr)} ${label}`);
    } else {
      setPrevValue(current);
      setExpression(`${formatNumber(display)} ${label}`);
    }

    setOperator(op);
    setWaitingForOperand(true);
    setJustEvaluated(false);
  }, [display, prevValue, operator, waitingForOperand]);

  const handleEquals = useCallback(() => {
    if (prevValue === null || operator === null) return;

    const current = parseFloat(display);
    const result = calculate(prevValue, current, operator);
    const resultStr = result === 'Error' ? 'Error' : String(result);

    const opSymbol = { '+': '+', '-': '−', '*': '×', '/': '÷' }[operator] || operator;
    setExpression(`${formatNumber(String(prevValue))} ${opSymbol} ${formatNumber(display)} =`);
    setDisplay(resultStr);
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setJustEvaluated(true);
  }, [display, prevValue, operator]);

  const handleClear = useCallback(() => {
    setDisplay('0');
    setExpression('');
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setJustEvaluated(false);
  }, []);

  const handleNegate = useCallback(() => {
    if (display === '0' || display === 'Error') return;
    setDisplay(String(parseFloat(display) * -1));
  }, [display]);

  const handlePercent = useCallback(() => {
    if (display === 'Error') return;
    const result = parseFloat(display) / 100;
    setDisplay(String(result));
  }, [display]);

  const handleClick = useCallback((btn, e) => {
    handleRipple(e, e.currentTarget);

    switch (btn.type) {
      case 'number':
        inputNumber(btn.label);
        break;
      case 'operator':
        inputOperator(btn.value, btn.label);
        break;
      case 'equals':
        handleEquals();
        break;
      case 'function':
        handleClear();
        break;
      case 'secondary':
        if (btn.label === '±') handleNegate();
        else if (btn.label === '%') handlePercent();
        break;
      default:
        break;
    }
  }, [inputNumber, inputOperator, handleEquals, handleClear, handleNegate, handlePercent, handleRipple]);

  const displayFormatted = display === 'Error' ? 'Error' : formatNumber(display);
  const isSmall = displayFormatted.length > 10;

  return (
    <>
      {/* Ambient Background */}
      <div className="app-background" aria-hidden="true">
        <div className="bg-orb bg-orb--purple" />
        <div className="bg-orb bg-orb--teal" />
        <div className="bg-orb bg-orb--pink" />
      </div>

      {/* Calculator */}
      <div className="calculator" ref={calculatorRef} role="application" aria-label="Calculator">
        {/* macOS-style Header */}
        <div className="calculator__header">
          <span className="calculator__dot calculator__dot--red" />
          <span className="calculator__dot calculator__dot--yellow" />
          <span className="calculator__dot calculator__dot--green" />
          <span className="calculator__title">Calculator</span>
        </div>

        {/* Display */}
        <div className="calculator__display" id="calculator-display">
          <div className="display__expression" id="display-expression">
            {expression}
          </div>
          <div
            className={`display__value ${isSmall ? 'display__value--small' : ''}`}
            id="display-value"
          >
            {displayFormatted}
          </div>
        </div>

        {/* Buttons */}
        <div className="calculator__buttons">
          {BUTTONS.map((btn) => (
            <button
              key={btn.id}
              id={btn.id}
              className={`btn btn--${btn.type}${btn.wide ? ' btn--zero' : ''}${
                btn.type === 'operator' && operator === btn.value && waitingForOperand
                  ? ' btn--active'
                  : ''
              }`}
              onClick={(e) => handleClick(btn, e)}
              aria-label={btn.label}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export default App;
