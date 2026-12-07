import EmBreve from '../components/EmBreve'

export default function Orcar() {
  return (
    <EmBreve
      titulo="Novo orçamento"
      texto="Aqui você vai escolher o cliente e os serviços, e o app soma custo, margem e total e gera o PDF. Enquanto isso, deixe o catálogo pronto."
      acao={{ para: '/mais/catalogo', rotulo: 'Abrir o catálogo' }}
    />
  )
}
