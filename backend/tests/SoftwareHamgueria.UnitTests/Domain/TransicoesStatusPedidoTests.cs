using SoftwareHamgueria.Application.Pedidos;
using SoftwareHamgueria.Domain.Entities;

namespace SoftwareHamgueria.UnitTests.Domain;

public class TransicoesStatusPedidoTests
{
    private static Pedido At(StatusPedido status)
    {
        var pedido = new Pedido(Guid.NewGuid(), "Ana");
        if (status == StatusPedido.Rascunho) pedido.AtualizarStatus(StatusPedido.Rascunho);
        if (status == StatusPedido.Pronto) pedido.AtualizarStatus(StatusPedido.Pronto);
        if (status == StatusPedido.Cancelado) pedido.Cancelar();
        return pedido;
    }

    [Theory(DisplayName = "012/CA-04: transições permitidas do status")]
    [InlineData(StatusPedido.Criado, StatusPedido.Pronto)]
    [InlineData(StatusPedido.Criado, StatusPedido.Cancelado)]
    [InlineData(StatusPedido.Criado, StatusPedido.Rascunho)]
    [InlineData(StatusPedido.Rascunho, StatusPedido.Criado)]
    [InlineData(StatusPedido.Rascunho, StatusPedido.Pronto)]
    [InlineData(StatusPedido.Rascunho, StatusPedido.Cancelado)]
    public void AllowedMoves(StatusPedido from, StatusPedido to)
    {
        var pedido = At(from);
        pedido.AtualizarStatus(to);
        Assert.Equal(to, pedido.Status);
    }

    [Theory(DisplayName = "012/CA-05 (falha): servido e cancelado são finais")]
    [InlineData(StatusPedido.Pronto, StatusPedido.Criado)]
    [InlineData(StatusPedido.Pronto, StatusPedido.Cancelado)]
    [InlineData(StatusPedido.Pronto, StatusPedido.Rascunho)]
    [InlineData(StatusPedido.Cancelado, StatusPedido.Pronto)]
    [InlineData(StatusPedido.Cancelado, StatusPedido.Criado)]
    [InlineData(StatusPedido.Cancelado, StatusPedido.Cancelado)]
    public void FinalStatuses_DoNotMove(StatusPedido from, StatusPedido to)
    {
        var pedido = At(from);
        Assert.False(pedido.PodeIrPara(to));
        Assert.Throws<InvalidOperationException>(() => pedido.AtualizarStatus(to));
        Assert.Equal(from, pedido.Status);
    }

    [Fact(DisplayName = "012/RN-01: o token de dono confere pelo hash, sem guardar o token")]
    public void OwnerToken_MatchesOnlyItsHash()
    {
        var token = TokenDonoPedido.New();
        var hash = TokenDonoPedido.Hash(token);

        Assert.True(TokenDonoPedido.Matches(hash, token));
        Assert.False(TokenDonoPedido.Matches(hash, TokenDonoPedido.New()));
        Assert.False(TokenDonoPedido.Matches(null, token));
        Assert.False(TokenDonoPedido.Matches(hash, null));
        Assert.DoesNotContain(token, hash);
        Assert.True(token.Length >= 43);
    }
}
