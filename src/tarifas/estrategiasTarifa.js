// Patrón Strategy: cada tipo de servicio tiene su propia forma de calcular la factura.
// El valor siempre se calcula en el servidor a partir del consumo registrado.

class EstrategiaTarifa {
  // Devuelve { tarifa, cargoFijo, valorTotal } en pesos colombianos.
  calcular(consumo) {
    throw new Error('Cada estrategia debe implementar calcular()');
  }

  redondear(valor) {
    return Math.round(valor * 100) / 100;
  }
}

// Acueducto: cargo fijo + valor por m³; desde 22 m³ (consumo suntuario) el m³ sube 30 %.
class TarifaAcueducto extends EstrategiaTarifa {
  calcular(consumo) {
    const cargoFijo = 12500;
    const tarifa = 4200;
    const basico = Math.min(consumo, 22);
    const exceso = Math.max(consumo - 22, 0);
    const valorTotal = cargoFijo + basico * tarifa + exceso * tarifa * 1.3;
    return { tarifa, cargoFijo, valorTotal: this.redondear(valorTotal) };
  }
}

// Energía: sin cargo fijo, valor por kWh; desde 173 kWh (subsistencia) el kWh sube 20 %.
class TarifaEnergia extends EstrategiaTarifa {
  calcular(consumo) {
    const cargoFijo = 0;
    const tarifa = 850;
    const basico = Math.min(consumo, 173);
    const exceso = Math.max(consumo - 173, 0);
    const valorTotal = basico * tarifa + exceso * tarifa * 1.2;
    return { tarifa, cargoFijo, valorTotal: this.redondear(valorTotal) };
  }
}

// Gas: cargo fijo + valor plano por m³.
class TarifaGas extends EstrategiaTarifa {
  calcular(consumo) {
    const cargoFijo = 4000;
    const tarifa = 3100;
    return { tarifa, cargoFijo, valorTotal: this.redondear(cargoFijo + consumo * tarifa) };
  }
}

const ESTRATEGIAS = {
  Acueducto: new TarifaAcueducto(),
  Energía: new TarifaEnergia(),
  Gas: new TarifaGas(),
};

// Contexto: elige la estrategia según el tipo de servicio.
class CalculadoraTarifa {
  calcular(tipoServicio, consumo) {
    const estrategia = ESTRATEGIAS[tipoServicio];
    if (!estrategia) throw new Error(`No hay tarifa para el tipo de servicio ${tipoServicio}`);
    return estrategia.calcular(consumo);
  }
}

module.exports = { CalculadoraTarifa, EstrategiaTarifa, TarifaAcueducto, TarifaEnergia, TarifaGas };
